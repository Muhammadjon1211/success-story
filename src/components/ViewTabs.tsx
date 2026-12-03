import { motion } from 'motion/react'

export type View = 'playground' | 'office'

const spring = { type: 'spring', stiffness: 420, damping: 34 } as const

const ICONS: Record<View, React.ReactNode> = {
  playground: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="6" cy="8" r="2.2" />
      <circle cx="13" cy="14" r="2.2" />
      <circle cx="18" cy="7" r="2.2" />
      <path d="M3 20h18" />
    </svg>
  ),
  office: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M5 21V4.5L13 3v18M13 8.5l6 1.5v11M3 21h18" />
      <path d="M8 7.5h2M8 11h2M8 14.5h2M16 13h1M16 16.5h1" strokeLinecap="round" />
    </svg>
  ),
}

export function ViewTabs({ view, setView, id }: { view: View; setView: (v: View) => void; id: string }) {
  return (
    <div className="tabs" role="tablist">
      {(['playground', 'office'] as const).map((v) => (
        <button
          key={v}
          role="tab"
          aria-selected={view === v}
          className={`tab${view === v ? ' active' : ''}`}
          onClick={() => setView(v)}
        >
          {view === v && <motion.span layoutId={`tab-pill-${id}`} className="tab-pill" transition={spring} />}
          <span className="tab-text">
            {ICONS[v]}
            {v === 'playground' ? 'Playground' : 'Office'}
          </span>
        </button>
      ))}
    </div>
  )
}
