import type { Student } from '../data/types'

export class ApiError extends Error {
  status: number
  fields: Record<string, string>
  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  let res: Response
  try {
    res = await fetch(url, { credentials: 'same-origin', ...init, signal: ctrl.signal })
  } catch (err) {
    throw new ApiError((err as Error).name === 'AbortError' ? 'The server took too long to answer' : 'Cannot reach the server', 0)
  } finally {
    clearTimeout(timer)
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> }
  if (!res.ok) throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status, body.fields)
  return body as T
}

const json = (method: string, data: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

/** What the form sends: flat, with socials as top-level fields. */
export interface StudentForm {
  fullName: string
  nickname: string
  group: string
  birthYear: string
  birthCity: string
  photo: string
  interviews: string
  offers: string
  courseFinishedAt: string
  hiredAt: string
  company: string
  role: string
  telegram: string
  instagram: string
  linkedin: string
  youtube: string
  /** '' = let the server guess from the name */
  gender: '' | 'male' | 'female'
}

export const emptyForm: StudentForm = {
  fullName: '', nickname: '', group: '', birthYear: '', birthCity: '', photo: '',
  interviews: '', offers: '', courseFinishedAt: '', hiredAt: '',
  company: '', role: '', telegram: '', instagram: '', linkedin: '', youtube: '', gender: '',
}

export function toForm(s: Student): StudentForm {
  return {
    fullName: s.fullName,
    nickname: s.nickname,
    group: s.group,
    birthYear: s.birthYear == null ? '' : String(s.birthYear),
    birthCity: s.birthCity ?? '',
    photo: s.photo ?? '',
    interviews: s.interviews == null ? '' : String(s.interviews),
    offers: s.offers == null ? '' : String(s.offers),
    courseFinishedAt: s.courseFinishedAt ?? '',
    hiredAt: s.hiredAt,
    company: s.company ?? '',
    role: s.role ?? '',
    telegram: s.socials.telegram ?? '',
    instagram: s.socials.instagram ?? '',
    linkedin: s.socials.linkedin ?? '',
    youtube: s.socials.youtube ?? '',
    gender: s.genderAuto ? '' : s.gender,
  }
}

export const api = {
  me: () => call<{ nickname: string }>('/api/admin/me'),
  login: (nickname: string, password: string) => call<{ nickname: string }>('/api/admin/login', json('POST', { nickname, password })),
  logout: () => call<{ ok: true }>('/api/admin/logout', { method: 'POST' }),
  list: () => call<Student[]>('/api/students'),
  create: (f: StudentForm) => call<Student>('/api/admin/students', json('POST', f)),
  update: (id: string, f: StudentForm) => call<Student>(`/api/admin/students/${id}`, json('PUT', f)),
  remove: (id: string) => call<{ ok: true }>(`/api/admin/students/${id}`, { method: 'DELETE' }),
  upload: (file: File) => {
    const body = new FormData()
    body.append('photo', file)
    return call<{ url: string }>('/api/admin/upload', { method: 'POST', body })
  },
  discardUpload: (url: string) => call<{ ok: true }>('/api/admin/upload/discard', json('POST', { url })),
}
