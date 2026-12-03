import type { Student } from './types'
import { PALETTE, ymd } from '../lib/utils'

// People come from the API (PostgreSQL). These are ES module live bindings:
// setStudents() replaces them and every importer sees the new values.
export let students: Student[] = []
export let GROUPS: string[] = []
export let YEARS: number[] = []
let colorMap = new Map<string, string>()

export function setStudents(list: Student[]) {
  students = list
  GROUPS = [...new Set(list.map((s) => s.group))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  YEARS = [...new Set(list.map((s) => ymd(s.hiredAt).y))].sort((a, b) => a - b)
  colorMap = new Map(GROUPS.map((g, i) => [g, PALETTE[i % PALETTE.length]!]))
}

export const groupColor = (group: string) => colorMap.get(group) ?? PALETTE[0]!

export async function fetchStudents(signal?: AbortSignal): Promise<Student[]> {
  const res = await fetch('/api/students', { signal })
  if (!res.ok) throw new Error(`Could not load success stories (${res.status})`)
  return (await res.json()) as Student[]
}
