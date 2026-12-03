import { AnimatePresence, motion } from 'motion/react'
import type { Theme } from '../lib/theme'

const icon = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: (at: { clientX: number; clientY: number }) => void }) {
  const dark = theme === 'dark'
  return (
    <button
      className="theme-toggle"
      onClick={(e) => onToggle({ clientX: e.clientX, clientY: e.clientY })}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={theme}
          className="tt-icon"
          initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 60, scale: 0.6 }}
          transition={{ type: 'spring', stiffness: 380, damping: 26 }}
        >
          {dark ? (
            <svg {...icon}>
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
            </svg>
          ) : (
            <svg {...icon}>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          )}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
