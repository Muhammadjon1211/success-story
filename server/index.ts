import express, { type NextFunction, type Request, type Response } from 'express'
import multer from 'multer'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { unlink } from 'node:fs/promises'
import path from 'node:path'
import {
  COOKIE, createSession, deleteSession, ensureAdmin, loginBlocked, loginFailed, loginOk,
  readCookie, requireAdmin, verifyPassword, type AdminRequest,
} from './auth.ts'
import { migrate, pool } from './db.ts'
import { ValidationError, createStudent, deleteStudent, listStudents, parseStudent, updateStudent } from './students.ts'

const ROOT = path.resolve(import.meta.dirname, '..')
const UPLOADS = path.join(ROOT, 'uploads')
const DIST = path.join(ROOT, 'dist')
const PORT = Number(process.env.PORT ?? 3201)
const PROD = process.env.NODE_ENV === 'production'
/** HTTPS-only cookie in production; COOKIE_SECURE=false while the site is served over plain HTTP */
const SECURE_COOKIE = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : PROD
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

mkdirSync(UPLOADS, { recursive: true })

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use(express.json({ limit: '100kb' }))

const wrap =
  (fn: (req: AdminRequest, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req as AdminRequest, res).catch(next)

/* ---------- public ---------- */

app.get('/api/students', wrap(async (_req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json(await listStudents())
}))

app.use('/uploads', express.static(UPLOADS, { maxAge: '30d', immutable: true, fallthrough: false }))

/* ---------- admin auth ---------- */

app.post('/api/admin/login', wrap(async (req, res) => {
  const ip = req.ip ?? 'unknown'
  if (loginBlocked(ip)) return res.status(429).json({ error: 'Too many attempts, try again in a few minutes' })
  const nickname = String(req.body?.nickname ?? '').trim()
  const password = String(req.body?.password ?? '')
  const { rows } = await pool.query<{ id: number; nickname: string; password_hash: string }>(
    'SELECT id, nickname, password_hash FROM admins WHERE lower(nickname) = lower($1)',
    [nickname],
  )
  const admin = rows[0]
  if (!admin || !(await verifyPassword(password, admin.password_hash))) {
    loginFailed(ip)
    return res.status(401).json({ error: 'Wrong nickname or password' })
  }
  loginOk(ip)
  const { token, expires } = await createSession(admin.id)
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: SECURE_COOKIE, expires, path: '/' })
  res.json({ nickname: admin.nickname })
}))

app.post('/api/admin/logout', wrap(async (req, res) => {
  const token = readCookie(req, COOKIE)
  if (token) await deleteSession(token)
  res.clearCookie(COOKIE, { path: '/' })
  res.json({ ok: true })
}))

app.get(
  '/api/admin/me',
  (req, res, next) => {
    requireAdmin(req as AdminRequest, res, next).catch(next)
  },
  (req, res) => {
    res.json({ nickname: (req as AdminRequest).admin!.nickname })
  },
)

/* ---------- admin: students ---------- */

const admin = express.Router()
admin.use((req, res, next) => {
  requireAdmin(req as AdminRequest, res, next).catch(next)
})

async function removeUpload(url: string | null | undefined) {
  if (!url?.startsWith('/uploads/')) return
  const file = path.join(UPLOADS, path.basename(url))
  await unlink(file).catch(() => {})
}

admin.post('/students', wrap(async (req, res) => {
  res.status(201).json(await createStudent(parseStudent(req.body)))
}))

admin.put('/students/:id', wrap(async (req, res) => {
  const id = String(req.params.id)
  if (!UUID.test(id)) return res.status(404).json({ error: 'Not found' })
  const result = await updateStudent(id, parseStudent(req.body))
  if (!result) return res.status(404).json({ error: 'Not found' })
  if (result.oldPhoto && result.oldPhoto !== result.dto.photo) await removeUpload(result.oldPhoto)
  res.json(result.dto)
}))

admin.delete('/students/:id', wrap(async (req, res) => {
  const id = String(req.params.id)
  if (!UUID.test(id)) return res.status(404).json({ error: 'Not found' })
  const gone = await deleteStudent(id)
  if (!gone) return res.status(404).json({ error: 'Not found' })
  await removeUpload(gone.photo)
  res.json({ ok: true })
}))

const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}${IMAGE_TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype in IMAGE_TYPES),
})

admin.post('/upload', upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a JPG, PNG or WebP image up to 5 MB' })
  res.status(201).json({ url: `/uploads/${req.file.filename}` })
})

/** Photos uploaded in the form but never saved (form cancelled) are cleaned up here. */
admin.post('/upload/discard', wrap(async (req, res) => {
  const url = String(req.body?.url ?? '')
  const { rows } = await pool.query('SELECT 1 FROM students WHERE photo = $1', [url])
  if (!rows.length) await removeUpload(url)
  res.json({ ok: true })
}))

app.use('/api/admin', admin)
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))

/* ---------- built frontend (production) ---------- */

if (existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: '1h' }))
  app.get(/.*/, (_req, res) => res.sendFile(path.join(DIST, 'index.html')))
}

/* ---------- errors ---------- */

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ValidationError) return res.status(400).json({ error: err.message, fields: err.fields })
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Photo must be 5 MB or smaller' : 'Upload failed' })
  }
  if ((err as { status?: number }).status === 404) return res.status(404).end()
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server' })
})

await migrate()
await ensureAdmin()
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`))
