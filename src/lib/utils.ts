import type { Socials } from '../data/types'

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3))

export interface YMD { y: number; m: number; d: number }

/** Parses YYYY-MM-DD without timezone surprises. m is 1-12. */
export function ymd(s: string): YMD {
  const [y, m, d] = s.split('-').map(Number)
  return { y, m, d: d || 1 }
}

/**
 * Group order used everywhere (floors, filters, admin): plain groups by number
 * (MIT, MIT4 … MIT33), then lettered ones (MIT-A4 …), then anything else, "No data yet" last.
 */
export function compareGroups(a: string, b: string): number {
  const key = (g: string): [number, string, string, number] => {
    if (g === 'NO DATA YET') return [3, '', '', 0]
    let m = /^([A-Z]+)\s*(\d*)$/.exec(g)
    if (m) return [0, m[1]!, '', Number(m[2] || 0)]
    m = /^([A-Z]+)[-\s]?([A-Z]+)-?(\d*)$/.exec(g)
    if (m) return [1, m[1]!, m[2]!, Number(m[3] || 0)]
    return [2, g, '', 0]
  }
  const A = key(a)
  const B = key(b)
  return A[0] - B[0] || A[1].localeCompare(B[1]) || A[2].localeCompare(B[2]) || A[3] - B[3] || a.localeCompare(b)
}

export function formatDate(s: string): string {
  const { y, m, d } = ymd(s)
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`
}

export function hash(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
}

export function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

// muted categorical colours, distinguishable on light and dark backgrounds
export const PALETTE = [
  '#4e79a7', '#f28e2b', '#e15759', '#59a14f', '#76b7b2', '#edc948',
  '#b07aa1', '#ff9da7', '#9c755f', '#6a8fd0', '#d37295', '#8cd17d',
  '#b6992d', '#499894', '#e48e4f', '#8f7ec4',
]

export type SocialKind = keyof Socials

export function socialUrl(kind: SocialKind, value: string): string {
  const v = value.trim()
  if (/^https?:\/\//i.test(v)) return v
  const handle = v.replace(/^@/, '')
  switch (kind) {
    case 'telegram': return `https://t.me/${handle}`
    case 'instagram': return `https://instagram.com/${handle}`
    case 'linkedin': return `https://www.linkedin.com/in/${handle}`
    case 'youtube': return `https://www.youtube.com/@${handle}`
  }
}
