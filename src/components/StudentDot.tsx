import { motion } from 'motion/react'
import { memo, type CSSProperties } from 'react'
import type { Student } from '../data/types'
import { groupColor } from '../data/students'
import { hash } from '../lib/utils'
import { Avatar } from './Avatar'

export const DOT = 46
const BOX_W = 96

export type DotState = 'normal' | 'hit' | 'dim'

interface Props {
  s: Student
  x: number
  y: number
  delay: number
  compact: boolean
  state: DotState
  selected: boolean
  onSelect: (s: Student) => void
}

export const StudentDot = memo(function StudentDot({ s, x, y, delay, compact, state, selected, onSelect }: Props) {
  const h = hash(s.id)
  const style = {
    left: x - BOX_W / 2,
    top: y - DOT / 2,
    '--c': groupColor(s.group),
    '--float-dur': `${4.2 + (h % 30) / 10}s`,
    '--float-delay': `-${(h % 60) / 10}s`,
  } as CSSProperties

  return (
    <div className={`dot ${state}${compact ? ' compact' : ''}`} style={style} data-match={state === 'hit' || undefined}>
      <motion.button
        type="button"
        className="dot-pop"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 22, delay }}
        onClick={() => onSelect(s)}
        aria-label={`${s.group} (${s.nickname}) – ${s.fullName}`}
      >
        <span className="dot-float">
          <span className="dot-inner">
            {selected ? (
              <span className="dot-avatar placeholder" />
            ) : (
              <motion.span
                layoutId={`pg-${s.id}`}
                className="dot-avatar"
                style={{ borderRadius: 999 }}
                transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              >
                <Avatar s={s} size={DOT} />
              </motion.span>
            )}
            <span className="dot-label">
              {s.group} <b>({s.nickname})</b>
            </span>
          </span>
        </span>
      </motion.button>
    </div>
  )
})
