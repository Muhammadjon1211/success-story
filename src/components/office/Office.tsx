import { AnimatePresence, motion } from 'motion/react'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { Student } from '../../data/types'
import { groupColor } from '../../data/students'
import { clamp, compareGroups, hash } from '../../lib/utils'
import { useSmoothScroll } from '../../lib/useSmoothScroll'
import { Sky, Street } from './Scenery'
import { Worker, layoutWorkers, type WorkerState } from './Worker'

interface FloorData { group: string; num: number; people: Student[] }

interface Props {
  students: Student[]
  matchIds: Set<string>
  periodIds: Set<string>
  dimActive: boolean
  hasQuery: boolean
  groups: string[]
  selectedId: string | null
  focusKey: string
  onSelect: (s: Student) => void
}

const PILLAR = 22

export function Office(p: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const scroll = useSmoothScroll(scrollerRef, 'y')
  const [width, setWidth] = useState(() => window.innerWidth - 330)
  const [current, setCurrent] = useState(0)
  const [dir, setDir] = useState<1 | -1>(1)
  const [elOpen, setElOpen] = useState(false)
  const currentRef = useRef(0)

  // lowest floor = the first group in group order
  const floors = useMemo<FloorData[]>(() => {
    const by = new Map<string, Student[]>()
    for (const s of p.students) {
      if (!by.has(s.group)) by.set(s.group, [])
      by.get(s.group)!.push(s)
    }
    // floor 1 is the first group: MIT, MIT4 … MIT33, then lettered groups like MIT-A4
    return [...by.entries()]
      .sort((a, b) => compareGroups(a[0], b[0]))
      .map(([group, people], i) => ({ group, num: i + 1, people: people.sort((a, b) => a.hiredAt.localeCompare(b.hiredAt)) }))
  }, [p.students])

  const compact = width < 760
  const bw = clamp(width - (compact ? 28 : 300), 320, 1240)
  const roomW = bw - PILLAR * 2
  const brand = (floors[0]?.group.split('-')[0] ?? 'HQ').slice(0, 5)

  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    setWidth(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  // start on the street, then track parallax + current floor
  useLayoutEffect(() => {
    const sc = scrollerRef.current
    const root = rootRef.current
    if (!sc || !root) return
    sc.scrollTop = sc.scrollHeight
    let raf = 0

    // Measured once (and again on resize), never while scrolling: reading positions every
    // frame, or setting a CSS variable on the root, made the browser restyle the whole
    // building each frame and scrolling dropped to a few fps.
    const layers = [...root.querySelectorAll<HTMLElement>('[data-depth]')].map((el) => ({ el, depth: Number(el.dataset.depth) }))
    let centers: { num: number; y: number }[] = []
    let max = 0
    const measure = () => {
      max = sc.scrollHeight - sc.clientHeight
      const top = sc.getBoundingClientRect().top - sc.scrollTop
      centers = [...sc.querySelectorAll<HTMLElement>('[data-floor]')].map((el) => {
        const r = el.getBoundingClientRect()
        return { num: Number(el.dataset.floor), y: r.top - top + r.height / 2 }
      })
    }

    const update = () => {
      raf = 0
      const up = Math.max(0, max - sc.scrollTop)
      for (const l of layers) l.el.style.transform = `translate3d(0, ${(up * l.depth).toFixed(1)}px, 0)`
      const mid = sc.scrollTop + sc.clientHeight * 0.55
      let best = 0
      let bestD = Infinity
      for (const c of centers) {
        const d = Math.abs(c.y - mid)
        if (d < bestD) {
          bestD = d
          best = c.num
        }
      }
      if (best !== currentRef.current) {
        setDir(best > currentRef.current ? 1 : -1)
        currentRef.current = best
        setCurrent(best)
      }
    }
    // While the building moves, the people hold still: their small loops would otherwise make the
    // browser restyle them every frame on top of the scroll, which slower phones can't keep up with.
    let still = 0
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
      if (!still) root.dataset.scrolling = ''
      clearTimeout(still)
      still = window.setTimeout(() => {
        still = 0
        delete root.dataset.scrolling
      }, 180)
    }
    measure()
    update()
    sc.addEventListener('scroll', onScroll, { passive: true })
    const ro = new ResizeObserver(() => {
      measure()
      onScroll()
    })
    ro.observe(sc)
    // floors change height when people are added or the layout switches to phone
    const building = sc.querySelector('.building')
    if (building) ro.observe(building)
    return () => {
      sc.removeEventListener('scroll', onScroll)
      ro.disconnect()
      cancelAnimationFrame(raf)
      clearTimeout(still)
    }
  }, [])

  const goTo = (num: number, ease = 0.075) => {
    const sc = scrollerRef.current
    const el = sc?.querySelector<HTMLElement>(`[data-floor="${num}"]`)
    if (!sc || !el) return
    const r = el.getBoundingClientRect()
    const top = r.top - sc.getBoundingClientRect().top + sc.scrollTop
    scroll.scrollTo(num === 0 ? sc.scrollHeight : top - (sc.clientHeight - r.height) / 2, ease)
  }

  // per-floor states, rebuilt only when filters change, so a floor change while
  // scrolling does not re-render every floor
  const floorStates = useMemo(() => {
    const stateOf = (s: Student): WorkerState =>
      !p.periodIds.has(s.id) ? 'away' : !p.dimActive ? 'normal' : !p.matchIds.has(s.id) ? 'dim' : p.hasQuery ? 'hit' : 'normal'
    return new Map(floors.map((f) => [f.group, f.people.map(stateOf)]))
  }, [floors, p.periodIds, p.matchIds, p.dimActive, p.hasQuery])

  // only floors on or near the screen keep animating (CSS pauses the rest)
  useEffect(() => {
    const sc = scrollerRef.current
    if (!sc) return
    const io = new IntersectionObserver(
      // an attribute React never renders, so re-renders don't wipe it
      (entries) => entries.forEach((e) => e.target.toggleAttribute('data-live', e.isIntersecting)),
      { root: sc, rootMargin: '200px 0px' },
    )
    sc.querySelectorAll('.floor[data-floor]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [floors, compact])

  const hitFloors = useMemo(() => {
    const out = new Set<number>()
    if (!p.dimActive) return out
    for (const f of floors) {
      if (f.people.some((s) => p.matchIds.has(s.id) && p.periodIds.has(s.id))) out.add(f.num)
    }
    return out
  }, [floors, p.dimActive, p.matchIds, p.periodIds])

  // a search or group pick rides the elevator to the lowest matching floor
  useEffect(() => {
    if (!p.dimActive) return
    const t = setTimeout(() => {
      const target = floors.find((f) => hitFloors.has(f.num))
      if (target) goTo(target.num, 0.06)
    }, 140)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.focusKey, p.dimActive])

  const total = p.students.filter((s) => p.periodIds.has(s.id)).length
  const cur = floors.find((f) => f.num === current)

  return (
    <div className={`office${compact ? ' compact' : ''}`} ref={rootRef}>
      <Sky />
      <div className="office-scroller" ref={scrollerRef}>
        <div className="world">
          <div className="building" style={{ width: bw }}>
            <Roof brand={brand} />
            {[...floors].reverse().map((f) => (
              <Floor
                key={f.group}
                f={f}
                roomW={roomW}
                compact={compact}
                off={p.groups.length > 0 && !p.groups.includes(f.group)}
                states={floorStates.get(f.group)!}
                selectedId={p.selectedId}
                onSelect={p.onSelect}
              />
            ))}
            <Lobby total={total} brand={brand} compact={compact} />
          </div>
          <Street width={width} buildingWidth={bw} />
        </div>
      </div>

      <AnimatePresence>
        {current === 0 && (
          <motion.button
            className="climb-hint"
            onClick={() => goTo(1)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <span className="climb-arrow">↑</span> Scroll up to visit the floors
          </motion.button>
        )}
      </AnimatePresence>

      {/* on phones the floor list folds into the display button */}
      <div className={`elevator${elOpen ? ' open' : ''}`} data-no-drag>
        <button type="button" className="el-display" onClick={() => setElOpen((o) => !o)} aria-expanded={elOpen} aria-label="Choose a floor">
          <span className={`el-dir ${dir > 0 ? 'up' : 'down'}`}>▲</span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={current}
              className="el-num"
              initial={{ y: dir * 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: dir * -18, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            >
              {current === 0 ? 'L' : current}
            </motion.span>
          </AnimatePresence>
          <span className="el-label" style={{ '--c': cur ? groupColor(cur.group) : 'var(--muted)' } as CSSProperties}>
            {cur ? cur.group : 'Lobby'}
            <small>{cur ? `${cur.people.filter((s) => p.periodIds.has(s.id)).length} at desks` : `${total} people`}</small>
          </span>
          <span className="el-caret" aria-hidden>▾</span>
        </button>
        <div className="el-buttons" data-own-scroll>
          {[...floors].reverse().map((f) => (
            <button
              key={f.group}
              className={`el-btn${current === f.num ? ' on' : ''}${hitFloors.has(f.num) ? ' hit' : ''}${p.groups.length && !p.groups.includes(f.group) ? ' off' : ''}`}
              style={{ '--c': groupColor(f.group) } as CSSProperties}
              onClick={() => { goTo(f.num); setElOpen(false) }}
              title={`${f.group} · floor ${f.num}`}
            >
              {current === f.num && <motion.span layoutId="el-ring" className="el-ring" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
              <span className="el-n">{f.num}</span>
              <em>{f.group}</em>
            </button>
          ))}
          <button className={`el-btn lobby${current === 0 ? ' on' : ''}`} onClick={() => { goTo(0); setElOpen(false) }} title="Lobby">
            {current === 0 && <motion.span layoutId="el-ring" className="el-ring" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
            <span className="el-n">L</span>
            <em>Lobby</em>
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------------- building parts ---------------- */

const Floor = memo(function Floor({ f, roomW, compact, off, states, selectedId, onSelect }: {
  f: FloorData
  roomW: number
  compact: boolean
  off: boolean
  states: WorkerState[]
  selectedId: string | null
  onSelect: (s: Student) => void
}) {
  const { points, rows, rise } = layoutWorkers(f.people.length, roomW, compact)
  const height = 232 + (rows - 1) * rise
  const lamps = Math.max(2, Math.round(roomW / 260))
  const decor = hash(f.group) % 3
  const atDesk = states.filter((s) => s !== 'away').length

  return (
    <section
      className={`floor${off ? ' off' : ''}`}
      data-floor={f.num}
      style={{ height, '--c': groupColor(f.group) } as CSSProperties}
    >
      <div className="slab" />
      <div className="room">
        <div className="r-wall" />
        <div className={`r-windows${compact ? ' compact' : ''}`} />
        <div className="r-lamps">
          {Array.from({ length: lamps }, (_, i) => (
            <span key={i} className="r-lamp" style={{ left: `${((i + 0.5) / lamps) * 100}%` }}>
              <i />
            </span>
          ))}
        </div>
        {!compact && (
          <>
            <div className="r-board">
              <b>{f.group}</b>
              <span>{atDesk} hired</span>
              <i className="r-chart" />
            </div>
            <div className="r-plant"><span /></div>
            <div className={`r-decor d${decor}`}><span /></div>
          </>
        )}
        <div className="r-floor" />
        {f.people.map((s, i) => (
          <Worker
            key={s.id}
            s={s}
            x={points[i]!.x}
            row={points[i]!.row}
            rise={rise}
            scale={points[i]!.scale}
            state={states[i]!}
            selected={selectedId === s.id}
            onSelect={onSelect}
          />
        ))}
        <div className="r-shade" />
      </div>
      <div className="pillar l" />
      <div className="pillar r" />
      <div className="plate">
        <span>{f.num}</span>
        <em>{f.group}</em>
      </div>
    </section>
  )
})

const Roof = memo(function Roof({ brand }: { brand: string }) {
  return (
    <div className="roof">
      <div className="roof-sign">
        {brand.split('').map((c, i) => (
          <span key={i} style={{ '--i': i } as CSSProperties}>{c}</span>
        ))}
      </div>
      <div className="antenna"><i /></div>
      <div className="tank"><span /></div>
      <div className="ac"><i /></div>
      <div className="ac two"><i /></div>
      <div className="solar" />
      <div className="parapet" />
    </div>
  )
})

const Lobby = memo(function Lobby({ total, brand, compact }: { total: number; brand: string; compact: boolean }) {
  return (
    <section className="lobby" data-floor={0}>
      <div className="slab" />
      <div className="lobby-room">
        <div className="r-wall" />
        <div className="lobby-sign">
          <b>{brand}</b> Success Stories
        </div>
        {!compact && <div className="lobby-glass l" />}
        {!compact && <div className="lobby-glass r" />}
        <div className="reception">
          <b>{total}</b>
          <small>alumni upstairs</small>
        </div>
        <div className="doors">
          <span className="door l" />
          <span className="door r" />
        </div>
        {!compact && <div className="r-plant big l"><span /></div>}
        {!compact && <div className="r-plant big r"><span /></div>}
        <div className="r-floor lobby-floor" />
      </div>
      <div className="pillar l" />
      <div className="pillar r" />
      <div className="canopy" />
      <div className="plate lobby-plate">
        <span>L</span>
        <em>Lobby</em>
      </div>
    </section>
  )
})
