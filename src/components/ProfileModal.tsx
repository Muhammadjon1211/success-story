import { motion, type Variants } from 'motion/react'
import { useEffect, useRef, type CSSProperties } from 'react'
import type { Student } from '../data/types'
import { groupColor } from '../data/students'
import { formatDate, socialUrl, type SocialKind } from '../lib/utils'
import { Avatar } from './Avatar'
import { Counter } from './Counter'
import { SOCIAL_LABEL, SocialIcon } from './SocialIcons'

const list: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.14 } },
}
const item: Variants = {
  hidden: { opacity: 0, y: 14, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { type: 'spring', stiffness: 300, damping: 28 } },
}

const NoData = () => <span className="no-data">No data yet</span>

const KINDS: SocialKind[] = ['telegram', 'instagram', 'linkedin', 'youtube']

export function ProfileModal({ s, onClose, layoutPrefix }: { s: Student; onClose: () => void; layoutPrefix: string }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const days = s.daysToHire
  const hasRate = s.interviews != null && s.offers != null && s.interviews > 0
  const rate = hasRate ? s.offers! / s.interviews! : 0
  const socials = KINDS.filter((k) => s.socials[k])

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-root" data-modal-open style={{ '--c': groupColor(s.group) } as CSSProperties}>
      <motion.div
        className="modal-backdrop"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={s.fullName}
        initial={{ opacity: 0, y: 48, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 28, scale: 0.96, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
        transition={{ type: 'spring', stiffness: 280, damping: 30 }}
      >
        <div className="modal-banner" />
        <button ref={closeRef} className="modal-close" onClick={onClose} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>

        <div className="modal-head">
          <motion.div
            layoutId={`${layoutPrefix}-${s.id}`}
            className="modal-avatar"
            style={{ borderRadius: 999 }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          >
            <Avatar s={s} size={116} />
          </motion.div>
        </div>

        <motion.div className="modal-body" variants={list} initial="hidden" animate="show">
          <motion.h2 variants={item} className="modal-name">{s.fullName}</motion.h2>
          <motion.div variants={item} className="modal-tags">
            <span className="tag group">{s.group}</span>
            <span className="tag">{s.nickname}</span>
            {s.role && <span className="tag soft">{s.role}{s.company ? ` · ${s.company}` : ''}</span>}
          </motion.div>

          <motion.div variants={item} className="info-row">
            <div className="info">
              <span className="info-k">Age</span>
              <span className="info-v">{s.age ?? <NoData />}</span>
            </div>
            <div className="info">
              <span className="info-k">Born in</span>
              <span className="info-v">{s.birthCity ?? <NoData />}</span>
            </div>
          </motion.div>

          {s.interviews == null && s.offers == null ? (
            // nothing known yet: one quiet line instead of three empty cards
            <motion.div variants={item} className="info-row single">
              <div className="info">
                <span className="info-k">Interviews and offers</span>
                <span className="info-v"><NoData /></span>
              </div>
            </motion.div>
          ) : (
          <motion.div variants={item} className="stat-row">
            <div className="stat-card">
              <span className="stat-v">{s.interviews != null ? <Counter value={s.interviews} /> : <NoData />}</span>
              <span className="stat-k">Interviews</span>
            </div>
            <div className="stat-card">
              <span className="stat-v">{s.offers != null ? <Counter value={s.offers} /> : <NoData />}</span>
              <span className="stat-k">Offers</span>
            </div>
            <div className="stat-card ring-card">
              <svg className="ring" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="26" className="ring-track" />
                <motion.circle
                  cx="32" cy="32" r="26" className="ring-fill"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: Math.max(0.02, rate) }}
                  transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.35 }}
                />
              </svg>
              <span className="ring-v">{hasRate ? <Counter value={Math.round(rate * 100)} suffix="%" /> : '—'}</span>
              <span className="stat-k">Offer rate</span>
            </div>
          </motion.div>
          )}

          <motion.div variants={item} className="journey">
            <div className="journey-end">
              <span className="j-dot" />
              <span className="j-k">Finished course</span>
              <span className="j-v">{s.courseFinishedAt ? formatDate(s.courseFinishedAt) : <NoData />}</span>
            </div>
            <div className="journey-line">
              <motion.span
                className="journey-fill"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1, ease: [0.65, 0, 0.35, 1], delay: 0.45 }}
              />
              {days != null && (
                <motion.span
                  className="journey-days"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 1.1 }}
                >
                  {days} days
                </motion.span>
              )}
            </div>
            <div className="journey-end right">
              <span className="j-dot on" />
              <span className="j-k">Got the job</span>
              <span className="j-v">{formatDate(s.hiredAt)}</span>
            </div>
          </motion.div>

          {socials.length > 0 && (
            <motion.div variants={item} className="socials">
              {socials.map((k) => (
                <a key={k} className={`social ${k}`} href={socialUrl(k, s.socials[k]!)} target="_blank" rel="noopener noreferrer">
                  <SocialIcon kind={k} />
                  <span>{SOCIAL_LABEL[k]}</span>
                </a>
              ))}
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </div>
  )
}
