import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ProfileModal } from './components/ProfileModal'
import { Sidebar, type Stats } from './components/Sidebar'
import { Timeline } from './components/Timeline'
import { ViewTabs, type View } from './components/ViewTabs'
import { Office } from './components/office/Office'
import type { Student } from './data/types'
import { students } from './data/students'
import { useTheme } from './lib/theme'
import { MONTHS, ymd } from './lib/utils'

// Office is the first screen; #playground opens the timeline (old #office links still land on Office)
const viewFromHash = (): View => (location.hash === '#playground' ? 'playground' : 'office')

export default function App() {
  const [view, setView] = useState<View>(viewFromHash)
  const [year, setYear] = useState<number | null>(null)
  const [month, setMonth] = useState<number | null>(null)
  const [groups, setGroups] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Student | null>(null)
  const [drawer, setDrawer] = useState(false)
  const { theme, toggle: toggleTheme } = useTheme()

  useEffect(() => {
    history.replaceState(null, '', view === 'playground' ? '#playground' : location.pathname)
  }, [view])
  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const q = query.trim().toLowerCase()
  const dimActive = groups.length > 0 || q.length > 0

  const matchIds = useMemo(
    () =>
      new Set(
        students
          .filter((s) => groups.length === 0 || groups.includes(s.group))
          .filter((s) => !q || s.nickname.toLowerCase().includes(q) || s.fullName.toLowerCase().includes(q))
          .map((s) => s.id),
      ),
    [groups, q],
  )

  const periodIds = useMemo(
    () =>
      new Set(
        students
          .filter((s) => {
            const d = ymd(s.hiredAt)
            return (year == null || d.y === year) && (month == null || d.m === month)
          })
          .map((s) => s.id),
      ),
    [year, month],
  )

  const matched = useMemo(() => students.filter((s) => periodIds.has(s.id) && matchIds.has(s.id)), [periodIds, matchIds])

  const stats: Stats = useMemo(() => {
    // people with no data yet are left out of the sums and the average
    const interviews = matched.reduce((n, s) => n + (s.interviews ?? 0), 0)
    const offers = matched.reduce((n, s) => n + (s.offers ?? 0), 0)
    const known = matched.filter((s) => s.daysToHire != null)
    const days = known.reduce((n, s) => n + s.daysToHire!, 0)
    return { alumni: matched.length, interviews, offers, avgDays: known.length ? Math.round(days / known.length) : 0 }
  }, [matched])

  const monthCounts = useMemo(() => {
    const c = Array<number>(12).fill(0)
    for (const s of students) {
      const d = ymd(s.hiredAt)
      if ((year == null || d.y === year) && matchIds.has(s.id)) c[d.m - 1]!++
    }
    return c
  }, [year, matchIds])

  const toggleGroup = useCallback(
    (g: string) => setGroups((gs) => (gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g])),
    [],
  )
  const reset = () => {
    setYear(null)
    setMonth(null)
    setGroups([])
    setQuery('')
  }
  const onSelect = useCallback((s: Student) => setSelected(s), [])
  const onClose = useCallback(() => setSelected(null), [])
  const changeView = (v: View) => {
    setSelected(null)
    setView(v)
    setDrawer(false)
  }

  const hasFilters = year != null || month != null || dimActive
  const periodLabel = [month != null ? MONTHS[month - 1] : null, year].filter(Boolean).join(' ') || 'All time'
  const focusKey = `${groups.join(',')}|${q}`

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        <Sidebar
          year={year}
          setYear={setYear}
          month={month}
          setMonth={setMonth}
          groups={groups}
          toggleGroup={toggleGroup}
          query={query}
          setQuery={setQuery}
          monthCounts={monthCounts}
          stats={stats}
          hasFilters={hasFilters}
          onReset={reset}
          open={drawer}
          onClose={() => setDrawer(false)}
          view={view}
          setView={changeView}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className={`stage view-${view}`}>
          <AnimatePresence mode="wait" initial={false}>
            {view === 'playground' ? (
              <motion.div
                key="playground"
                className="view"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.015 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="stage-top">
                  <AnimatePresence mode="popLayout">
                    <motion.span
                      key={periodLabel}
                      className="period"
                      initial={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
                      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    >
                      {periodLabel}
                    </motion.span>
                  </AnimatePresence>
                  <span className="hint">Drag or scroll to explore · click a person</span>
                </div>

                <Timeline
                  students={students}
                  year={year}
                  month={month}
                  dimActive={dimActive}
                  matchIds={matchIds}
                  selectedId={selected?.id ?? null}
                  focusKey={focusKey}
                  onSelect={onSelect}
                />

                <AnimatePresence>
                  {matched.length === 0 && (
                    <motion.div
                      className="empty-state"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92 }}
                    >
                      {students.length === 0 ? (
                        <p>No success stories yet</p>
                      ) : (
                        <>
                          <p>Nobody matches these filters</p>
                          <button onClick={reset}>Reset filters</button>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.div
                key="office"
                className="view"
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <Office
                  students={students}
                  matchIds={matchIds}
                  periodIds={periodIds}
                  dimActive={dimActive}
                  hasQuery={q.length > 0}
                  groups={groups}
                  selectedId={selected?.id ?? null}
                  focusKey={focusKey}
                  onSelect={onSelect}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mobile-bar">
            <button className="drawer-btn" onClick={() => setDrawer(true)}>Filters</button>
            <ViewTabs view={view} setView={changeView} id="mobile" />
          </div>
        </main>

        <AnimatePresence>
          {selected && (
            <ProfileModal
              key={selected.id}
              s={selected}
              onClose={onClose}
              layoutPrefix={view === 'office' ? 'of' : 'pg'}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
