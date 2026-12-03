// One-time setup: creates the database user and database named in DATABASE_URL.
// Asks for the password of the PostgreSQL superuser ("postgres"); nothing is stored.
import pg from 'pg'
import { stdin, stdout } from 'node:process'

const url = new URL(process.env.DATABASE_URL ?? '')
const user = decodeURIComponent(url.username)
const password = decodeURIComponent(url.password)
const database = url.pathname.slice(1)
const ident = /^[a-z_][a-z0-9_]*$/
if (!ident.test(user) || !ident.test(database)) {
  console.error('DATABASE_URL user and database names must be lowercase letters, digits and _')
  process.exit(1)
}

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    stdout.write(question)
    let value = ''
    stdin.setRawMode?.(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    const onData = (ch: string) => {
      if (ch === '\r' || ch === '\n') {
        stdin.setRawMode?.(false)
        stdin.pause()
        stdin.off('data', onData)
        stdout.write('\n')
        resolve(value)
      } else if (ch === '\u0003') {
        process.exit(130)
      } else if (ch === '\u007f' || ch === '\b') {
        value = value.slice(0, -1)
      } else {
        value += ch
      }
    }
    stdin.on('data', onData)
  })
}

if (!stdin.isTTY) {
  console.error('This needs a real terminal to ask for the password. Open PowerShell in this folder and run: npm run db:create')
  process.exit(1)
}

const superUser = process.env.PG_SUPERUSER ?? 'postgres'
const superPassword = await askHidden(`Password for PostgreSQL user "${superUser}" on ${url.hostname}:${url.port || 5432}: `)
const admin = new pg.Client({ host: url.hostname, port: Number(url.port || 5432), user: superUser, password: superPassword, database: 'postgres' })

try {
  await admin.connect()
  const role = await admin.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [user])
  const pw = `'${password.replace(/'/g, "''")}'`
  if (role.rowCount) {
    await admin.query(`ALTER ROLE ${user} WITH LOGIN PASSWORD ${pw}`)
    console.log(`user ${user}: password updated`)
  } else {
    await admin.query(`CREATE ROLE ${user} WITH LOGIN PASSWORD ${pw}`)
    console.log(`user ${user}: created`)
  }
  const db = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [database])
  if (db.rowCount) console.log(`database ${database}: already exists`)
  else {
    await admin.query(`CREATE DATABASE ${database} OWNER ${user}`)
    console.log(`database ${database}: created`)
  }
  console.log('Done. Start the API with: npm run dev:api')
} catch (err) {
  console.error('Setup failed:', (err as Error).message)
  process.exitCode = 1
} finally {
  await admin.end().catch(() => {})
}
