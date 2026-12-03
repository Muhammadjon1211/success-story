import { useEffect, useState } from 'react'
import App from './App'
import { fetchStudents, setStudents } from './data/students'

type State = { status: 'loading' } | { status: 'ready' } | { status: 'error'; message: string }

/** Loads everyone from the API once, then shows the app. */
export function Root() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 15_000)
    fetchStudents(ctrl.signal)
      .then((list) => {
        if (cancelled) return
        setStudents(list)
        setState({ status: 'ready' })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const timedOut = (err as Error).name === 'AbortError'
        setState({ status: 'error', message: timedOut ? 'The server took too long to answer' : 'Could not load success stories. Is the server running?' })
      })
      .finally(() => clearTimeout(timer))
    return () => {
      cancelled = true
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [attempt])

  if (state.status === 'ready') return <App />
  return (
    <div className="boot">
      {state.status === 'loading' ? (
        <span className="boot-spinner" aria-label="Loading" />
      ) : (
        <div className="boot-error">
          <p>{state.message}</p>
          <button
            onClick={() => {
              setState({ status: 'loading' })
              setAttempt((n) => n + 1)
            }}
          >
            Try again
          </button>
        </div>
      )}
    </div>
  )
}
