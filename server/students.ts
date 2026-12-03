import { pool } from './db.ts'

/** Shape the frontend uses (matches src/data/types.ts). */
export interface StudentDto {
  id: string
  fullName: string
  nickname: string
  group: string
  birthYear: number
  /** worked out from birthYear: this year minus the birth year */
  age: number
  birthCity: string
  photo?: string
  interviews: number
  offers: number
  courseFinishedAt: string
  hiredAt: string
  company?: string
  role?: string
  socials: { telegram?: string; instagram?: string; linkedin?: string; youtube?: string }
}

interface Row {
  id: string
  full_name: string
  nickname: string
  group_name: string
  birth_year: number
  birth_city: string
  photo: string | null
  interviews: number
  offers: number
  course_finished_at: string
  hired_at: string
  company: string | null
  role: string | null
  telegram: string | null
  instagram: string | null
  linkedin: string | null
  youtube: string | null
}

const opt = (v: string | null) => v ?? undefined

const thisYear = () => new Date().getFullYear()

/** Only the year is known, so this is the age the person turns this year. */
export const ageFromBirthYear = (birthYear: number) => thisYear() - birthYear

export function toDto(r: Row): StudentDto {
  return {
    id: r.id,
    fullName: r.full_name,
    nickname: r.nickname,
    group: r.group_name,
    birthYear: r.birth_year,
    age: ageFromBirthYear(r.birth_year),
    birthCity: r.birth_city,
    photo: opt(r.photo),
    interviews: r.interviews,
    offers: r.offers,
    courseFinishedAt: r.course_finished_at,
    hiredAt: r.hired_at,
    company: opt(r.company),
    role: opt(r.role),
    socials: { telegram: opt(r.telegram), instagram: opt(r.instagram), linkedin: opt(r.linkedin), youtube: opt(r.youtube) },
  }
}

export async function listStudents(): Promise<StudentDto[]> {
  const { rows } = await pool.query<Row>('SELECT * FROM students ORDER BY hired_at, group_name, nickname')
  return rows.map(toDto)
}

/* ---------- validation: every rule lives here, the admin form only mirrors it ---------- */

export interface StudentInput {
  fullName: string
  nickname: string
  group: string
  birthYear: number
  birthCity: string
  photo: string | null
  interviews: number
  offers: number
  courseFinishedAt: string
  hiredAt: string
  company: string | null
  role: string | null
  telegram: string | null
  instagram: string | null
  linkedin: string | null
  youtube: string | null
}

export class ValidationError extends Error {
  fields: Record<string, string>
  constructor(fields: Record<string, string>) {
    super('Please fix the highlighted fields')
    this.fields = fields
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

function isRealDate(s: string) {
  if (!DATE.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

export function parseStudent(body: unknown): StudentInput {
  const b = (body ?? {}) as Record<string, unknown>
  const errors: Record<string, string> = {}
  const str = (k: string, max = 120) => {
    const v = typeof b[k] === 'string' ? (b[k] as string).trim() : ''
    if (v.length > max) errors[k] = `At most ${max} characters`
    return v
  }
  const optStr = (k: string, max = 200) => str(k, max) || null
  const int = (k: string) => {
    const v = typeof b[k] === 'number' ? b[k] : typeof b[k] === 'string' && b[k] !== '' ? Number(b[k]) : NaN
    if (!Number.isInteger(v)) errors[k] = 'Enter a whole number'
    return v as number
  }

  const input: StudentInput = {
    fullName: str('fullName'),
    nickname: str('nickname', 40),
    group: str('group', 40).toUpperCase(),
    birthYear: int('birthYear'),
    birthCity: str('birthCity', 80),
    photo: optStr('photo', 300),
    interviews: int('interviews'),
    offers: int('offers'),
    courseFinishedAt: str('courseFinishedAt', 10),
    hiredAt: str('hiredAt', 10),
    company: optStr('company', 120),
    role: optStr('role', 120),
    telegram: optStr('telegram'),
    instagram: optStr('instagram'),
    linkedin: optStr('linkedin'),
    youtube: optStr('youtube'),
  }

  if (!input.fullName) errors.fullName = 'Required'
  if (!input.nickname) errors.nickname = 'Required'
  if (!input.group) errors.group = 'Required'
  else if (!/^[A-Z0-9][A-Z0-9 _-]*$/.test(input.group)) errors.group = 'Letters, digits and dashes, e.g. MIT-A4'
  if (!input.birthCity) errors.birthCity = 'Required'
  if (!errors.birthYear) {
    const age = ageFromBirthYear(input.birthYear)
    if (age < 10 || age > 100) errors.birthYear = `Between ${thisYear() - 100} and ${thisYear() - 10}`
  }
  if (!errors.interviews && input.interviews < 0) errors.interviews = 'Cannot be negative'
  if (!errors.offers && input.offers < 0) errors.offers = 'Cannot be negative'
  if (!errors.offers && !errors.interviews && input.offers > input.interviews) errors.offers = 'Cannot be more than interviews'
  if (!isRealDate(input.courseFinishedAt)) errors.courseFinishedAt = 'Pick a date'
  if (!isRealDate(input.hiredAt)) errors.hiredAt = 'Pick a date'
  else if (input.hiredAt > new Date().toISOString().slice(0, 10)) errors.hiredAt = 'Cannot be in the future'
  if (input.photo && !input.photo.startsWith('/uploads/') && !/^https:\/\//.test(input.photo)) errors.photo = 'Upload a photo or use an https link'

  if (Object.keys(errors).length) throw new ValidationError(errors)
  return input
}

const COLS = `full_name, nickname, group_name, birth_year, birth_city, photo, interviews, offers,
  course_finished_at, hired_at, company, role, telegram, instagram, linkedin, youtube`

const values = (s: StudentInput) => [
  s.fullName, s.nickname, s.group, s.birthYear, s.birthCity, s.photo, s.interviews, s.offers,
  s.courseFinishedAt, s.hiredAt, s.company, s.role, s.telegram, s.instagram, s.linkedin, s.youtube,
]

function uniqueClash(err: unknown) {
  return (err as { code?: string }).code === '23505'
}

export async function createStudent(s: StudentInput): Promise<StudentDto> {
  try {
    const { rows } = await pool.query<Row>(
      `INSERT INTO students (${COLS}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      values(s),
    )
    return toDto(rows[0]!)
  } catch (err) {
    if (uniqueClash(err)) throw new ValidationError({ nickname: `${s.group} already has someone called ${s.nickname}` })
    throw err
  }
}

export async function updateStudent(id: string, s: StudentInput): Promise<{ dto: StudentDto; oldPhoto: string | null } | null> {
  try {
    const { rows } = await pool.query<Row & { old_photo: string | null }>(
      `UPDATE students t SET (${COLS}, updated_at) = ($2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17, now())
       FROM (SELECT photo AS old_photo FROM students WHERE id = $1) o
       WHERE t.id = $1 RETURNING t.*, o.old_photo`,
      [id, ...values(s)],
    )
    return rows[0] ? { dto: toDto(rows[0]), oldPhoto: rows[0].old_photo } : null
  } catch (err) {
    if (uniqueClash(err)) throw new ValidationError({ nickname: `${s.group} already has someone called ${s.nickname}` })
    throw err
  }
}

export async function deleteStudent(id: string): Promise<{ photo: string | null } | null> {
  const { rows } = await pool.query<{ photo: string | null }>('DELETE FROM students WHERE id = $1 RETURNING photo', [id])
  return rows[0] ?? null
}
