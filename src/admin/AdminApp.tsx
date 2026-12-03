import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { Avatar } from '../components/Avatar'
import { ThemeToggle } from '../components/ThemeToggle'
import { GROUPS, groupColor, setStudents } from '../data/students'
import type { Student } from '../data/types'
import { useTheme } from '../lib/theme'
import { formatDate } from '../lib/utils'
import { ApiError, api } from './api'
import { StudentDrawer } from './StudentDrawer'
import './admin.css'

type Auth = { status: 'checking' } | { status: 'out' } | { status: 'in'; nickname: string }

export default function AdminApp() {
  const { theme, toggle } = useTheme()
  const [auth, setAuth] = useState<Auth>({ status: 'checking' })

  useEffect(() => {
    document.title = 'Admin · Success Stories'
    api
      .me()
      .then((me) => setAuth({ status: 'in', nickname: me.nickname }))
      .catch(() => setAuth({ status: 'out' }))
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div className="admin">
        {auth.status === 'checking' && (
          <div className="boot">
            <span className="boot-spinner" />
          </div>
        )}
        {auth.status === 'out' && <Login onIn={(nickname) => setAuth({ status: 'in', nickname })} theme={theme} onTheme={toggle} />}
        {auth.status === 'in' && (
          <Dashboard nickname={auth.nickname} onOut={() => setAuth({ status: 'out' })} theme={theme} onTheme={toggle} />
        )}
      </div>
    </MotionConfig>
  )
}

/* ---------------- sign in ---------------- */

function Login({ onIn, theme, onTheme }: { onIn: (nickname: string) => void; theme: ReturnType<typeof useTheme>['theme']; onTheme: ReturnType<typeof useTheme>['toggle'] }) {
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const me = await api.login(nickname, password)
      onIn(me.nickname)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-theme">
        <ThemeToggle theme={theme} onToggle={onTheme} />
      </div>
      <motion.form
        className="login"
        onSubmit={submit}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className="login-head">
          <div className="brand-mark" aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 17l6-6 4 4 8-8" />
              <path d="M15 7h6v6" />
            </svg>
          </div>
          <div>
            <h1>Admin sign in</h1>
            <p>Success Stories</p>
          </div>
        </div>
        <label className="field">
          <span>Nickname</span>
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} autoComplete="username" autoFocus required />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        <AnimatePresence>
          {error && (
            <motion.p className="form-error" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              {error}
            </motion.p>
          )}
        </AnimatePresence>
        <button className="btn primary block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <a className="login-back" href="/">← Back to the site</a>
      </motion.form>
    </div>
  )
}

/* ---------------- dashboard ---------------- */

type Drawer = { mode: 'closed' } | { mode: 'new' } | { mode: 'edit'; student: Student }

function Dashboard({ nickname, onOut, theme, onTheme }: { nickname: string; onOut: () => void; theme: ReturnType<typeof useTheme>['theme']; onTheme: ReturnType<typeof useTheme>['toggle'] }) {
  const [list, setList] = useState<Student[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [drawer, setDrawer] = useState<Drawer>({ mode: 'closed' })
  const [confirm, setConfirm] = useState<Student | null>(null)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    try {
      const data = await api.list()
      setStudents(data)
      setList(data)
      setLoadError('')
    } catch (err) {
      setLoadError((err as Error).message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(t)
  }, [toast])

  const signOut = async () => {
    await api.logout().catch(() => {})
    onOut()
  }

  const onAuthError = (err: unknown) => {
    if (err instanceof ApiError && err.status === 401) onOut()
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (list ?? [])
      .filter((s) => !group || s.group === group)
      .filter((s) => !q || s.fullName.toLowerCase().includes(q) || s.nickname.toLowerCase().includes(q) || (s.company ?? '').toLowerCase().includes(q))
      .sort((a, b) => b.hiredAt.localeCompare(a.hiredAt))
  }, [list, query, group])

  const doDelete = async (s: Student) => {
    try {
      await api.remove(s.id)
      setConfirm(null)
      setToast(`${s.fullName} deleted`)
      // update the list right away, refresh in the background
      setList((l) => (l ? l.filter((x) => x.id !== s.id) : l))
      void load()
    } catch (err) {
      onAuthError(err)
      setToast((err as Error).message)
      setConfirm(null)
    }
  }

  return (
    <div className="dash">
      <header className="dash-top">
        <div className="dash-brand">
          <div className="brand-mark" aria-hidden>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 17l6-6 4 4 8-8" />
              <path d="M15 7h6v6" />
            </svg>
          </div>
          <b>Success Stories</b>
          <span className="dash-tag">Admin</span>
        </div>
        <div className="dash-actions">
          <a className="btn ghost" href="/" target="_blank" rel="noopener">View site ↗</a>
          <ThemeToggle theme={theme} onToggle={onTheme} />
          <span className="dash-user">{nickname}</span>
          <button className="btn" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <main className="dash-main">
        <div className="dash-head">
          <div>
            <h1>People</h1>
            <p>{list ? `${list.length} success ${list.length === 1 ? 'story' : 'stories'}` : 'Loading…'}</p>
          </div>
          <button className="btn primary" onClick={() => setDrawer({ mode: 'new' })}>+ Add person</button>
        </div>

        <div className="toolbar">
          <div className="search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, nickname or company" />
          </div>
          <select className="select" value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">All groups</option>
            {GROUPS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        {loadError && (
          <div className="notice error">
            {loadError} <button className="link" onClick={load}>Try again</button>
          </div>
        )}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Person</th>
                <th>Group</th>
                <th>Hired</th>
                <th className="num">Interviews</th>
                <th className="num">Offers</th>
                <th>Job</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {shown.map((s) => (
                  <motion.tr
                    key={s.id}
                    layout="position"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{ '--c': groupColor(s.group) } as CSSProperties}
                  >
                    <td>
                      <div className="person">
                        <span className="person-avatar"><Avatar s={s} /></span>
                        <div>
                          <b>{s.fullName}</b>
                          <span>{s.nickname} · {s.birthCity ?? '—'}, {s.age ?? '—'}</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="group-pill"><i />{s.group}</span></td>
                    <td className="nowrap">{formatDate(s.hiredAt)}</td>
                    <td className="num">{s.interviews ?? '—'}</td>
                    <td className="num">{s.offers ?? '—'}</td>
                    <td className="muted">{[s.role, s.company].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="row-actions">
                      <button className="btn small" onClick={() => setDrawer({ mode: 'edit', student: s })}>Edit</button>
                      <button className="btn small danger-ghost" onClick={() => setConfirm(s)}>Delete</button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {list && shown.length === 0 && (
            <div className="table-empty">
              {list.length === 0 ? (
                <>
                  <b>No people yet</b>
                  <span>Add the first success story and it will appear on the site right away.</span>
                  <button className="btn primary" onClick={() => setDrawer({ mode: 'new' })}>+ Add person</button>
                </>
              ) : (
                <span>Nobody matches this search</span>
              )}
            </div>
          )}
        </div>
      </main>

      <AnimatePresence>
        {drawer.mode !== 'closed' && (
          <StudentDrawer
            key="drawer"
            student={drawer.mode === 'edit' ? drawer.student : null}
            groups={GROUPS}
            onClose={() => setDrawer({ mode: 'closed' })}
            onAuthError={onAuthError}
            onSaved={(s, isNew) => {
              setDrawer({ mode: 'closed' })
              setToast(isNew ? `${s.fullName} added` : `${s.fullName} saved`)
              void load()
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirm && (
          <div className="confirm-root" key="confirm">
            <motion.div className="confirm-backdrop" onClick={() => setConfirm(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div
              className="confirm"
              role="alertdialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            >
              <h2>Delete {confirm.fullName}?</h2>
              <p>They will disappear from the site. This cannot be undone.</p>
              <div className="confirm-actions">
                <button className="btn" onClick={() => setConfirm(null)} autoFocus>Cancel</button>
                <button className="btn danger" onClick={() => doDelete(confirm)}>Delete</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div className="toast" key={toast} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
