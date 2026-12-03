import type { StudentInput } from './students.ts'

// Made-up placeholder people, only inserted by `npm run db:seed-demo`.
// Deterministic: same output on every load.

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20261130)
const pick = <T,>(a: readonly T[]): T => a[Math.floor(rand() * a.length)]!
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min

const MALE = ['Aziz', 'Jasur', 'Sardor', 'Bekzod', 'Otabek', 'Javohir', 'Doniyor', 'Rustam', 'Sherzod', 'Akmal', 'Timur', 'Bobur', 'Ulugbek', 'Jamshid', 'Eldor']
const FEMALE = ['Dilnoza', 'Madina', 'Nilufar', 'Kamola', 'Shahnoza', 'Malika', 'Sevara', 'Zarina', 'Gulnora', 'Feruza', 'Laylo', 'Nodira', 'Mohira', 'Dildora', 'Munisa']
const LAST = ['Karimov', 'Rahimov', 'Toshmatov', 'Yusupov', 'Nazarov', 'Ismoilov', 'Qodirov', 'Ergashev', 'Mirzayev', 'Saidov', 'Xolmatov', 'Usmonov', 'Aliyev', 'Sobirov']
const NICK_M = ['John', 'Alex', 'Leo', 'Max', 'Sam', 'Dan', 'Ben', 'Tom', 'Ray', 'Jack', 'Nick', 'Mark', 'Paul', 'Adam', 'Kyle', 'Ryan', 'Eric', 'Luke']
const NICK_F = ['Mia', 'Kate', 'Nina', 'Eva', 'Lily', 'Zoe', 'Ann', 'Ivy', 'Emma', 'Sara', 'Lucy', 'Rose', 'Amy', 'Tina', 'Jane', 'Ella', 'Luna', 'Ruby']
const CITIES = ['Tashkent', 'Samarkand', 'Bukhara', 'Namangan', 'Andijan', 'Fergana', 'Nukus', 'Khiva', 'Qarshi', 'Termez', 'Jizzakh', 'Navoi', 'Gulistan', 'Kokand']
const COMPANIES = ['Nova Labs', 'Silk Pay', 'Orbit Systems', 'Bright Cloud', 'Pixel Forge', 'Atlas Tech', 'Northwind', 'Kite Data', 'Lumen Apps', 'Stack Bridge', 'Blue Harbor', 'Quantum Leaf']
const ROLES = ['Frontend Developer', 'Backend Developer', 'Full-stack Developer', 'Mobile Developer', 'QA Engineer', 'DevOps Engineer', 'Data Analyst']

const COHORTS: [group: string, finished: string][] = [
  ['MIT-A1', '2023-11-20'], ['MIT-A2', '2024-01-25'], ['MIT-B1', '2024-03-15'],
  ['MIT-A3', '2024-05-20'], ['MIT-A4', '2024-07-18'], ['MIT-B2', '2024-09-12'],
  ['MIT-A5', '2024-11-22'], ['MIT-A6', '2025-01-30'], ['MIT-B3', '2025-03-20'],
  ['MIT-A7', '2025-05-22'], ['MIT-A8', '2025-07-24'], ['MIT-B4', '2025-09-18'],
  ['MIT-A9', '2025-11-20'], ['MIT-A10', '2026-01-29'], ['MIT-B5', '2026-03-26'],
  ['MIT-A11', '2026-05-28'], ['MIT-A12', '2026-07-30'], ['MIT-B6', '2026-09-24'],
]

const CUTOFF = Date.UTC(2026, 10, 28)

function addDays(iso: string, days: number): { iso: string; t: number } {
  const [y, m, d] = iso.split('-').map(Number)
  const t = Date.UTC(y!, m! - 1, d! + days)
  return { iso: new Date(t).toISOString().slice(0, 10), t }
}

function build(): StudentInput[] {
  const out: StudentInput[] = []
  for (const [group, finished] of COHORTS) {
    const used = new Set<string>()
    const size = int(5, 10)
    for (let i = 0; i < size; i++) {
      const female = rand() < 0.45
      const first = pick(female ? FEMALE : MALE)
      const last = pick(LAST) + (female ? 'a' : '')
      let nick = pick(female ? NICK_F : NICK_M)
      while (used.has(nick)) nick = pick(female ? NICK_F : NICK_M)
      used.add(nick)

      const hired = addDays(finished, int(6, 170))
      if (hired.t > CUTOFF) continue

      const interviews = int(3, 34)
      const offers = Math.min(interviews, rand() < 0.6 ? 1 : int(2, 5))
      const handle = `${first}_${last}`.toLowerCase()

      out.push({
        fullName: `${first} ${last}`,
        nickname: nick,
        group,
        birthYear: new Date().getFullYear() - int(19, 34),
        birthCity: pick(CITIES),
        photo: null,
        interviews,
        offers,
        courseFinishedAt: finished,
        hiredAt: hired.iso,
        company: pick(COMPANIES),
        role: pick(ROLES),
        telegram: `@${handle}`,
        instagram: rand() < 0.75 ? handle : null,
        linkedin: rand() < 0.85 ? handle.replace('_', '-') : null,
        youtube: rand() < 0.3 ? `@${handle}` : null,
        gender: female ? 'female' : 'male',
      })
    }
  }
  return out
}

export const demoStudents: StudentInput[] = build()
