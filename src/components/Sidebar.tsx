import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { GROUPS, YEARS, groupColor } from '../data/students'
import { MONTHS_SHORT } from '../lib/utils'
import { Counter } from './Counter'
import { ThemeToggle } from './ThemeToggle'
import { ViewTabs, type View } from './ViewTabs'
import type { Theme } from '../lib/theme'

const pill = { type: 'spring', stiffness: 420, damping: 34 } as const

export interface Stats { alumni: number; interviews: number; offers: number; avgDays: number }

interface Props {
  year: number | null
  setYear: (y: number | null) => void
  month: number | null
  setMonth: (m: number | null) => void
  groups: string[]
  toggleGroup: (g: string) => void
  query: string
  setQuery: (q: string) => void
  monthCounts: number[]
  stats: Stats
  hasFilters: boolean
  onReset: () => void
  open: boolean
  onClose: () => void
  view: View
  setView: (v: View) => void
  theme: Theme
  onToggleTheme: (at: { clientX: number; clientY: number }) => void
}

export function Sidebar(p: Props) {
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <aside className={`sidebar${p.open ? ' open' : ''}`}>
      <div className="brand">
        <div className="brand-mark" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 17l6-6 4 4 8-8" />
            <path d="M15 7h6v6" />
          </svg>
        </div>
        <div>
          <h1>Success Stories</h1>
          <p>Graduates and when they got hired</p>
        </div>
        <button className="sidebar-close" onClick={p.onClose} aria-label="Close filters">×</button>
      </div>

      <div className="view-row">
        <ViewTabs view={p.view} setView={p.setView} id="side" />
        <ThemeToggle theme={p.theme} onToggle={p.onToggleTheme} />
      </div>

      <div className="stats">
        <div className="stat"><span className="stat-n"><Counter value={p.stats.alumni} /></span><span className="stat-l">Hired</span></div>
        <div className="stat"><span className="stat-n"><Counter value={p.stats.offers} /></span><span className="stat-l">Offers</span></div>
        <div className="stat"><span className="stat-n"><Counter value={p.stats.interviews} /></span><span className="stat-l">Interviews</span></div>
        <div className="stat"><span className="stat-n"><Counter value={p.stats.avgDays} /></span><span className="stat-l">Avg days to job</span></div>
      </div>

      <div className="search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={searchRef}
          value={p.query}
          onChange={(e) => p.setQuery(e.target.value)}
          placeholder="Search nickname"
          spellCheck={false}
        />
        <AnimatePresence>
          {p.query ? (
            <motion.button
              key="clear"
              className="search-clear"
              onClick={() => p.setQuery('')}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              aria-label="Clear search"
            >
              ×
            </motion.button>
          ) : (
            <motion.kbd key="kbd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>/</motion.kbd>
          )}
        </AnimatePresence>
      </div>

      <section className="filter">
        <h3>Year</h3>
        <div className="chips">
          {[null, ...YEARS].map((y) => {
            const active = p.year === y
            return (
              <button key={y ?? 'all'} className={`chip${active ? ' active' : ''}`} onClick={() => p.setYear(y)}>
                {active && <motion.span layoutId="year-pill" className="chip-pill" transition={pill} />}
                <span className="chip-text">{y ?? 'All'}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="filter">
        <h3>Month</h3>
        <div className="months-grid">
          {MONTHS_SHORT.map((name, i) => {
            const m = i + 1
            const active = p.month === m
            const n = p.monthCounts[i] ?? 0
            return (
              <button
                key={name}
                className={`chip month${active ? ' active' : ''}${n === 0 ? ' empty' : ''}`}
                onClick={() => p.setMonth(active ? null : m)}
              >
                {active && <motion.span layoutId="month-pill" className="chip-pill" transition={pill} />}
                <span className="chip-text">{name}</span>
                <span className="chip-count">{n}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="filter grow">
        <h3>Group</h3>
        <div className="chips groups">
          {GROUPS.map((g) => {
            const active = p.groups.includes(g)
            return (
              <motion.button
                key={g}
                layout
                className={`chip group${active ? ' active' : ''}`}
                style={{ '--c': groupColor(g) } as CSSProperties}
                onClick={() => p.toggleGroup(g)}
                whileTap={{ scale: 0.92 }}
                transition={pill}
              >
                <span className="group-dot" />
                <span className="chip-text">{g}</span>
              </motion.button>
            )
          })}
        </div>
      </section>

      <AnimatePresence>
        {p.hasFilters && (
          <motion.div
            className="reset-bar"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={pill}
          >
            <button className="reset" onClick={p.onReset}>Reset filters</button>
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  )
}
