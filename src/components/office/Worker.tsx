import { memo, type CSSProperties } from 'react'
import type { Student } from '../../data/types'
import { groupColor } from '../../data/students'
import { hash } from '../../lib/utils'
import { ToonPerson } from './ToonPerson'

export type WorkerState = 'normal' | 'hit' | 'dim' | 'away'

export const UNIT = 124
/** how much higher each row further back sits */
export const ROW_RISE = 70

interface Props {
  s: Student
  x: number
  row: number
  /** how far up each row sits and this person's size (both from layoutWorkers) */
  rise: number
  scale: number
  state: WorkerState
  selected: boolean
  onSelect: (s: Student) => void
}

export const Worker = memo(function Worker({ s, x, row, rise, scale, state, selected, onSelect }: Props) {
  const h = hash(s.id)
  const style = {
    left: x - UNIT / 2,
    bottom: 16 + row * rise,
    zIndex: 10 - row,
    '--c': groupColor(s.group),
    '--row-scale': scale,
    '--tag-scale': 1 / scale,
    '--type': `${0.22 + (h % 9) / 100}s`,
    '--bob': `${2.6 + (h % 17) / 10}s`,
    '--delay': `-${(h % 40) / 10}s`,
    '--code': `${5 + (h % 50) / 10}s`,
    '--hue': `${(h % 5) * 40}deg`,
    '--ry': `${((h >> 3) % 7) * 5 - 15}deg`,
    '--look': `${7 + (h % 60) / 10}s`,
    '--blink': `${3.5 + (h % 30) / 10}s`,
  } as CSSProperties
  const hasMug = h % 3 === 0
  const hasPlant = h % 7 === 2

  return (
    <div className={`worker ${state}${selected ? ' selected' : ''}`} style={style}>
      <div className="w-spot" />
      <div className="w-chair" />
      <button
        type="button"
        className="w-person"
        onClick={() => onSelect(s)}
        tabIndex={state === 'away' ? -1 : 0}
        aria-label={`${s.group} (${s.nickname}) – ${s.fullName}`}
      >
        <span className="w-tag">
          <i />
          <b>{s.nickname}</b>
          <em>{s.group}</em>
        </span>
        <span className="w-arrow" />
        <ToonPerson s={s} />
      </button>
      <div className="w-monitor">
        <div className="w-screen">
          <div className="w-code" />
        </div>
        <div className="w-stand" />
      </div>
      <div className="w-laptop"><span /></div>
      <div className="w-desk">
        <div className="w-top" />
        <div className="w-front" />
      </div>
      {hasMug && <div className="w-mug"><span /></div>}
      {hasPlant && <div className="w-cactus" />}
      <div className="w-glow" />
    </div>
  )
})

/** on phones: smaller people, 3 to a row, rows stacked so nobody hides behind a desk */
const PHONE_SCALE = 0.76
const PHONE_RISE = 140

/**
 * Places workers in rows: front row first, extra rows sit further back.
 * Wide screens use depth (back rows overlap a little); phones stack rows apart instead.
 */
export function layoutWorkers(n: number, roomW: number, compact: boolean) {
  const scale = compact ? PHONE_SCALE : 1
  const rise = compact ? PHONE_RISE : ROW_RISE
  const unit = UNIT * scale
  const left = compact ? 6 : 176
  const right = compact ? 6 : 118
  const avail = Math.max(unit, roomW - left - right)
  const perRow = Math.max(1, Math.floor(avail / unit))
  const rows = Math.max(1, Math.ceil(n / perRow))
  const points: { x: number; row: number; scale: number }[] = []
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / perRow)
    const c = i % perRow
    const inRow = row === rows - 1 ? n - row * perRow : perRow
    // back rows sit in the gaps of the row in front (depth only on wide screens)
    const shift = compact || row === 0 ? 0 : row % 2 ? unit / 2 : unit / 4
    const x0 = left + (avail - inRow * unit) / 2 - (row && !compact ? unit / 4 : 0)
    points.push({ x: x0 + c * unit + unit / 2 + shift, row, scale: compact ? scale : 1 - row * 0.12 })
  }
  return { points, rows, rise }
}
