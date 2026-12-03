import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { Student } from '../data/types'
import { MONTHS_SHORT, clamp, hash, ymd } from '../lib/utils'
import { useSmoothScroll, type SmoothScroll } from '../lib/useSmoothScroll'
import { StudentDot, type DotState } from './StudentDot'

const COL_W = 168
const CELL = 104
const YEAR_H = 58
const MONTH_H = 48
const MINIMAP_H = 74
const IDEAL_ROW = 86
const MIN_ROW = 58

const colSpring = { type: 'spring', stiffness: 220, damping: 30, mass: 0.9 } as const

interface Column {
  key: string
  y: number
  m: number
  students: Student[]
}

interface Point { s: Student; x: number; y: number }
interface ColumnLayout { width: number; points: Point[]; compact: boolean }

function layoutColumn(list: Student[], h: number): ColumnLayout {
  const n = list.length
  const usable = h - 24
  // as many rows as fit at a comfortable spacing; only add columns when they don't
  const fitRows = Math.max(1, Math.floor(usable / IDEAL_ROW))
  const perRow = Math.max(1, Math.ceil(n / fitRows))
  const rows = Math.max(1, Math.ceil(n / perRow))
  const width = Math.max(COL_W, perRow * CELL + 16)
  const rowH = Math.max(MIN_ROW, Math.min(IDEAL_ROW, usable / rows))
  const top = (h - rows * rowH) / 2

  const points = list.map((s, i) => {
    const r = Math.floor(i / perRow)
    const c = i % perRow
    const inRow = r === rows - 1 ? n - r * perRow : perRow
    const x0 = (width - inRow * CELL) / 2
    const j = hash(s.id)
    // single file: zig-zag left/right; several per row: stagger vertically
    const zx = perRow === 1 && n > 1 ? (r % 2 ? 24 : -24) : 0
    const zy = perRow > 1 ? (c % 2 ? 1 : -1) * rowH * 0.1 : 0
    return {
      s,
      x: x0 + c * CELL + CELL / 2 + zx + ((j % 9) - 4),
      y: top + r * rowH + rowH / 2 - 10 + zy + (((j >> 5) % 7) - 3),
    }
  })
  return { width, points, compact: rowH < 72 }
}

interface Props {
  students: Student[]
  year: number | null
  month: number | null
  dimActive: boolean
  matchIds: Set<string>
  selectedId: string | null
  focusKey: string
  onSelect: (s: Student) => void
}

export function Timeline({ students, year, month, dimActive, matchIds, selectedId, focusKey, onSelect }: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const scroll = useSmoothScroll(scrollerRef)
  const [height, setHeight] = useState(640)
  const firstPaint = useRef(true)

  useLayoutEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setHeight(el.clientHeight))
    ro.observe(el)
    setHeight(el.clientHeight)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    const t = setTimeout(() => (firstPaint.current = false), 50)
    return () => clearTimeout(t)
  }, [])

  const areaH = Math.max(240, height - YEAR_H - MONTH_H - MINIMAP_H)

  const columns = useMemo<Column[]>(() => {
    if (!students.length) return []
    const byKey = new Map<number, Student[]>()
    for (const s of students) {
      const { y, m } = ymd(s.hiredAt)
      const k = y * 12 + (m - 1)
      if (!byKey.has(k)) byKey.set(k, [])
      byKey.get(k)!.push(s)
    }
    const keys = [...byKey.keys()]
    const lo = Math.min(...keys)
    const hi = Math.max(...keys)
    const out: Column[] = []
    for (let k = lo; k <= hi; k++) {
      const list = (byKey.get(k) ?? []).sort((a, b) => a.hiredAt.localeCompare(b.hiredAt))
      out.push({ key: `${Math.floor(k / 12)}-${(k % 12) + 1}`, y: Math.floor(k / 12), m: (k % 12) + 1, students: list })
    }
    return out
  }, [students])

  const layouts = useMemo(
    () => new Map(columns.map((c) => [c.key, layoutColumn(c.students, areaH)])),
    [columns, areaH],
  )

  const years = useMemo(() => [...new Set(columns.map((c) => c.y))], [columns])
  const isVisible = (c: Column) => (year == null || c.y === year) && (month == null || c.m === month)
  const visible = columns.filter(isVisible)

  const now = new Date()
  const nowKey = `${now.getFullYear()}-${now.getMonth() + 1}`

  // period filter changed → glide back to the start
  const periodKey = `${year}-${month}`
  const lastPeriod = useRef(periodKey)
  useEffect(() => {
    if (lastPeriod.current === periodKey) return
    lastPeriod.current = periodKey
    scroll.scrollTo(0, 0.08)
  }, [periodKey, scroll])

  // group / name filter changed → centre the first match
  useEffect(() => {
    if (!dimActive) return
    const t = setTimeout(() => {
      const sc = scrollerRef.current
      const hit = sc?.querySelector<HTMLElement>('[data-match]')
      if (!sc || !hit) return
      const left = hit.getBoundingClientRect().left - sc.getBoundingClientRect().left + sc.scrollLeft
      scroll.scrollTo(left - sc.clientWidth / 2 + 48, 0.07)
    }, 120)
    return () => clearTimeout(t)
  }, [focusKey, dimActive, scroll])

  let colIndex = 0

  return (
    <div className="timeline">
      <motion.div className="scroller" ref={scrollerRef} layoutScroll>
        <div className="track" ref={trackRef}>
          {years.map((y) => {
            const cols = columns.filter((c) => c.y === y && isVisible(c))
            const yearCount = cols.reduce((n, c) => n + c.students.filter((s) => !dimActive || matchIds.has(s.id)).length, 0)
            return (
              <div key={y} className={`year-group${cols.length ? '' : ' empty'}`}>
                <div className="year-head" style={{ height: YEAR_H }}>
                  <span className="year-label">
                    {y}
                    <motion.span key={yearCount} className="year-count" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                      {yearCount} hired
                    </motion.span>
                  </span>
                </div>
                <div className="months">
                  <AnimatePresence initial={false}>
                    {cols.map((c) => {
                      const L = layouts.get(c.key)!
                      const ci = colIndex++
                      const hits = dimActive ? c.students.filter((s) => matchIds.has(s.id)).length : c.students.length
                      return (
                        <motion.div
                          key={c.key}
                          className={`month-col${c.key === nowKey ? ' is-now' : ''}`}
                          initial={{ width: 0, opacity: 0 }}
                          animate={{ width: L.width, opacity: 1 }}
                          exit={{ width: 0, opacity: 0, transition: { width: colSpring, opacity: { duration: 0.18 } } }}
                          transition={{ width: colSpring, opacity: { duration: 0.35, delay: 0.08 } }}
                        >
                          <div className="month-head" style={{ height: MONTH_H }}>
                            <span className="month-name">{MONTHS_SHORT[c.m - 1]}</span>
                            {c.students.length > 0 && (
                              <span className={`month-badge${dimActive && hits === 0 ? ' off' : ''}`}>{hits}</span>
                            )}
                            {c.key === nowKey && <span className="now-pill">now</span>}
                          </div>
                          <div className="month-area" style={{ height: areaH }}>
                            {L.points.map((p, i) => {
                              const state: DotState = !dimActive ? 'normal' : matchIds.has(p.s.id) ? 'hit' : 'dim'
                              const delay = firstPaint.current ? Math.min(0.15 + ci * 0.035 + i * 0.04, 1.6) : 0.12 + i * 0.03
                              return (
                                <StudentDot
                                  key={p.s.id}
                                  s={p.s}
                                  x={p.x}
                                  y={p.y}
                                  delay={delay}
                                  compact={L.compact}
                                  state={state}
                                  selected={selectedId === p.s.id}
                                  onSelect={onSelect}
                                />
                              )
                            })}
                          </div>
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              </div>
            )
          })}
        </div>
      </motion.div>

      <Minimap
        scrollerRef={scrollerRef}
        trackRef={trackRef}
        scroll={scroll}
        bars={visible.map((c) => ({
          key: c.key,
          y: c.y,
          m: c.m,
          width: layouts.get(c.key)!.width,
          total: c.students.length,
          hits: dimActive ? c.students.filter((s) => matchIds.has(s.id)).length : c.students.length,
        }))}
      />
    </div>
  )
}

interface Bar { key: string; y: number; m: number; width: number; total: number; hits: number }

function Minimap({ scrollerRef, trackRef, scroll, bars }: {
  scrollerRef: RefObject<HTMLDivElement | null>
  trackRef: RefObject<HTMLDivElement | null>
  scroll: SmoothScroll
  bars: Bar[]
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const winRef = useRef<HTMLDivElement>(null)
  const maxCount = Math.max(1, ...bars.map((b) => b.total))

  useEffect(() => {
    const sc = scrollerRef.current
    const track = trackRef.current
    const root = rootRef.current
    const win = winRef.current
    if (!sc || !track || !root || !win) return
    const update = () => {
      const total = sc.scrollWidth || 1
      const w = root.clientWidth
      const ww = Math.min(w, (sc.clientWidth / total) * w)
      const left = (sc.scrollLeft / total) * w
      win.style.transform = `translateX(${left}px)`
      win.style.width = `${ww}px`
      win.style.opacity = ww >= w - 1 ? '0' : '1'
    }
    update()
    sc.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(track)
    ro.observe(sc)
    return () => {
      sc.removeEventListener('scroll', update)
      ro.disconnect()
    }
  }, [scrollerRef, trackRef])

  const seek = (clientX: number, ease: number) => {
    const sc = scrollerRef.current
    const root = rootRef.current
    if (!sc || !root) return
    const r = root.getBoundingClientRect()
    const ratio = clamp((clientX - r.left) / r.width, 0, 1)
    scroll.scrollTo(ratio * sc.scrollWidth - sc.clientWidth / 2, ease)
  }

  return (
    <div className="minimap-wrap" style={{ height: MINIMAP_H }} data-no-drag>
      <div
        className="minimap"
        ref={rootRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          seek(e.clientX, 0.1)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e.clientX, 0.25)
        }}
      >
        <div className="minimap-bars">
          {bars.map((b, i) => (
            <div key={b.key} className="mm-col" style={{ flexGrow: b.width }}>
              {(i === 0 || bars[i - 1]!.y !== b.y) && <span className="mm-year">{b.y}</span>}
              <div className="mm-bar" style={{ height: `${(b.total / maxCount) * 100}%` }}>
                <div className="mm-hit" style={{ height: b.total ? `${(b.hits / b.total) * 100}%` : 0 }} />
              </div>
            </div>
          ))}
        </div>
        <div className="minimap-window" ref={winRef} />
      </div>
    </div>
  )
}
