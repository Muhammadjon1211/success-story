import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type { NextFunction, Request, Response } from 'express'
import { pool } from './db.ts'

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>

export const COOKIE = 'ss_admin'
const SESSION_DAYS = 7

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await scrypt(password, salt, 32)
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltB64, keyB64] = stored.split('$')
  if (algo !== 'scrypt' || !saltB64 || !keyB64) return false
  const expected = Buffer.from(keyB64, 'base64')
  const key = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length)
  return timingSafeEqual(key, expected)
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

/** Makes sure the admin from .env exists and has the .env password. */
export async function ensureAdmin() {
  const nickname = process.env.ADMIN_NICKNAME?.trim()
  const password = process.env.ADMIN_PASSWORD
  if (!nickname || !password) {
    console.warn('ADMIN_NICKNAME / ADMIN_PASSWORD not set: no admin account was created')
    return
  }
  const { rows } = await pool.query<{ id: number; password_hash: string }>(
    'SELECT id, password_hash FROM admins WHERE nickname = $1',
    [nickname],
  )
  if (!rows[0]) {
    await pool.query('INSERT INTO admins (nickname, password_hash) VALUES ($1, $2)', [nickname, await hashPassword(password)])
    console.log(`admin "${nickname}" created`)
  } else if (!(await verifyPassword(password, rows[0].password_hash))) {
    await pool.query('UPDATE admins SET password_hash = $2 WHERE id = $1', [rows[0].id, await hashPassword(password)])
    await pool.query('DELETE FROM admin_sessions WHERE admin_id = $1', [rows[0].id])
    console.log(`admin "${nickname}" password updated from .env`)
  }
}

export async function createSession(adminId: number) {
  const token = randomBytes(32).toString('base64url')
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000)
  await pool.query('DELETE FROM admin_sessions WHERE expires_at < now()')
  await pool.query('INSERT INTO admin_sessions (token_hash, admin_id, expires_at) VALUES ($1, $2, $3)', [sha256(token), adminId, expires])
  return { token, expires }
}

export async function deleteSession(token: string) {
  await pool.query('DELETE FROM admin_sessions WHERE token_hash = $1', [sha256(token)])
}

export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie
  if (!header) return undefined
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim())
  }
  return undefined
}

export interface AdminRequest extends Request {
  admin?: { id: number; nickname: string }
}

export async function requireAdmin(req: AdminRequest, res: Response, next: NextFunction) {
  const token = readCookie(req, COOKIE)
  if (!token) return res.status(401).json({ error: 'Not signed in' })
  const { rows } = await pool.query<{ id: number; nickname: string }>(
    `SELECT a.id, a.nickname FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  )
  if (!rows[0]) return res.status(401).json({ error: 'Session expired, sign in again' })
  req.admin = rows[0]
  next()
}

/** Very small in-memory brake on password guessing: 8 failures per IP per 10 minutes. */
const failures = new Map<string, { n: number; until: number }>()
export function loginBlocked(ip: string) {
  const f = failures.get(ip)
  return !!f && f.n >= 8 && f.until > Date.now()
}
export function loginFailed(ip: string) {
  const f = failures.get(ip)
  if (!f || f.until < Date.now()) failures.set(ip, { n: 1, until: Date.now() + 600_000 })
  else f.n++
}
export function loginOk(ip: string) {
  failures.delete(ip)
}
