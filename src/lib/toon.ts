import type { Student } from '../data/types'
import { hash, mulberry32 } from './utils'

/**
 * Cartoon look for one person, derived from their id, so the same person
 * always gets the same face, hair and skin tone. Drawn in a 100×100 box.
 */
export interface Look {
  skin: string
  skinShade: string
  hair: string
  /** inner SVG markup (no <svg> wrapper), with classes the office animates */
  svg: string
  /** standalone image of the head, for round avatars */
  avatarUrl: string
}

const SKIN = ['#f8d7bb', '#f0c39e', '#dfa67c', '#c4875a', '#9c6643', '#74492e']
const HAIR = ['#2b1d17', '#47301f', '#6b4127', '#93603a', '#d0a35c', '#e6c886', '#1f1f2a', '#9a3b26', '#b8b8c4']
const IRIS = ['#2a2030', '#2b3f6e', '#2f5a3a', '#4a2f22']

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16)
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)))
  return `#${[c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

const HAIR_FRONT: Record<string, (h: string, hi: string) => string> = {
  short: (h, hi) =>
    `<path d="M12 54C8 24 30 9 50 9s42 15 38 45c-3-11-10-18-20-20-8 5-28 5-36 0-10 2-15 9-18 20z" fill="${h}"/>` +
    `<path d="M30 18c8-4 22-5 32-1" stroke="${hi}" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>`,
  part: (h, hi) =>
    `<path d="M12 56C6 22 34 7 56 10c24 3 38 20 32 46-2-12-9-21-20-24-10 4-28 3-36-4-8 8-16 15-20 28z" fill="${h}"/>` +
    `<path d="M58 15c10 2 18 7 22 15" stroke="${hi}" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>`,
  curly: (h, hi) =>
    `<g fill="${h}"><circle cx="20" cy="42" r="11"/><circle cx="26" cy="27" r="13"/><circle cx="40" cy="18" r="13"/><circle cx="56" cy="17" r="13"/><circle cx="71" cy="24" r="13"/><circle cx="80" cy="40" r="11"/><circle cx="34" cy="32" r="10"/><circle cx="50" cy="29" r="10"/><circle cx="66" cy="32" r="10"/></g>` +
    `<g fill="${hi}" opacity=".45"><circle cx="38" cy="14" r="3"/><circle cx="58" cy="13" r="3"/><circle cx="24" cy="24" r="2.5"/></g>`,
  spiky: (h, hi) =>
    `<path d="M12 52C10 34 16 24 24 20l-2-10 12 6 6-12 8 10 8-11 6 12 12-6-2 11c8 5 14 15 12 32-4-10-12-16-22-18-10 4-26 4-36 0-10 2-16 8-18 18z" fill="${h}" stroke="${h}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M34 20c6-3 16-3 22 0" stroke="${hi}" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>`,
  buzz: (h) =>
    `<path d="M15 50C14 26 32 15 50 15s36 11 35 35c-5-11-17-17-35-17S20 39 15 50z" fill="${h}" opacity=".92"/>`,
  bun: (h, hi) =>
    `<circle cx="50" cy="9" r="11" fill="${h}"/><path d="M44 5c3-2 8-2 11 0" stroke="${hi}" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".7"/>` +
    `<path d="M12 54C8 24 30 13 50 13s42 11 38 41c-3-11-10-18-20-20-8 5-28 5-36 0-10 2-15 9-18 20z" fill="${h}"/>`,
  long: (h, hi) =>
    `<path d="M12 58C8 24 30 9 50 9s42 15 38 49c-4-14-12-22-20-24-6 3-10 3-18-4-8 7-12 7-18 4-8 2-16 10-20 24z" fill="${h}"/>` +
    `<path d="M30 17c8-4 22-5 32-1" stroke="${hi}" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>`,
}
const STYLES = Object.keys(HAIR_FRONT)

const cache = new Map<string, Look>()

export function lookOf(s: Student): Look {
  const hit = cache.get(s.id)
  if (hit) return hit

  const r = mulberry32(hash(s.id) ^ 0x51ed27)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]!
  const skin = pick(SKIN)
  const skinShade = shade(skin, 0.84)
  const hair = r() < 0.06 ? HAIR[8]! : pick(HAIR.slice(0, 8))
  const hairHi = shade(hair, 1.45)
  const iris = pick(IRIS)
  const style = pick(STYLES)
  const beard = style !== 'long' && style !== 'bun' && r() < 0.15
  const glasses = r() < 0.22
  const blush = r() < 0.7
  const openSmile = r() < 0.35

  const back =
    style === 'long'
      ? `<rect x="9" y="16" width="82" height="82" rx="32" fill="${hair}"/><rect x="9" y="16" width="82" height="82" rx="32" fill="#000" opacity=".12"/>`
      : ''
  const ears = `<g fill="${skin}"><circle cx="15" cy="62" r="8"/><circle cx="85" cy="62" r="8"/></g><g fill="${skinShade}"><circle cx="15" cy="62" r="4"/><circle cx="85" cy="62" r="4"/></g>`
  const head =
    `<rect x="15" y="22" width="70" height="72" rx="28" fill="${skin}"/>` +
    `<path d="M15 66c2 18 16 28 35 28s33-10 35-28c-6 12-18 18-35 18S21 78 15 66z" fill="#000" opacity=".06"/>` +
    `<ellipse cx="36" cy="38" rx="16" ry="9" fill="#fff" opacity=".18"/>`
  const beardSvg = beard
    ? `<path d="M17 64c2 22 16 32 33 32s31-10 33-32c-4 8-12 12-20 12-4-4-9-5-13-5s-9 1-13 5c-8 0-16-4-20-12z" fill="${hair}"/>`
    : ''
  const brows = `<g stroke="${shade(hair, 0.9)}" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M31 47q7-4 13 0"/><path d="M56 47q7-4 13 0"/></g>`
  const eyes =
    `<g class="t-eyes"><ellipse cx="38" cy="58" rx="5" ry="6.5" fill="${iris}"/><ellipse cx="62" cy="58" rx="5" ry="6.5" fill="${iris}"/>` +
    `<circle cx="36.3" cy="55.6" r="1.9" fill="#fff"/><circle cx="60.3" cy="55.6" r="1.9" fill="#fff"/></g>`
  const cheeks = blush ? `<g fill="#f08f8f" opacity=".4"><ellipse cx="28" cy="69" rx="6" ry="3.6"/><ellipse cx="72" cy="69" rx="6" ry="3.6"/></g>` : ''
  const nose = `<path d="M48 65q2 3 4 0" stroke="${skinShade}" stroke-width="2.6" stroke-linecap="round" fill="none"/>`
  const smile = openSmile
    ? `<path class="t-m1" d="M41 72q9 10 18 0z" fill="#7a2e2e"/><path class="t-m1" d="M45 76q5 3 10 0" fill="#e8757a"/>`
    : `<path class="t-m1" d="M42 72q8 7 16 0" stroke="#7a2e2e" stroke-width="3" stroke-linecap="round" fill="none"/>`
  const open = `<g class="t-m2"><path d="M40 71q10 13 20 0z" fill="#7a2e2e"/><path d="M44.5 76.5q5.5 4 11 0" fill="#e8757a"/></g>`
  const specs = glasses
    ? `<g stroke="#20202a" stroke-width="2.4" fill="#fff" fill-opacity=".12"><circle cx="38" cy="58" r="9.5"/><circle cx="62" cy="58" r="9.5"/></g><path d="M47.5 57q2.5-2 5 0" stroke="#20202a" stroke-width="2.4" fill="none"/>`
    : ''
  const face = `<g class="t-face">${cheeks}${brows}${eyes}${specs}${nose}${smile}${open}</g>`
  const svg = `${back}${ears}${head}${beardSvg}${face}<g class="t-hair">${HAIR_FRONT[style]!(hair, hairHi)}</g>`

  const avatar = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 4 96 96"><style>.t-m2{display:none}</style>${svg}</svg>`
  const look: Look = {
    skin,
    skinShade,
    hair,
    svg,
    avatarUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatar)}`,
  }
  cache.set(s.id, look)
  return look
}
