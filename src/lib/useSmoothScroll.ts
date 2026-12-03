import { useEffect, useRef, type RefObject } from 'react'
import { clamp } from './utils'

export interface SmoothScroll {
  scrollTo: (pos: number, ease?: number) => void
  scrollBy: (d: number) => void
  /** true right after a drag: the click that follows should be ignored */
  wasDragged: () => boolean
}

type Axis = 'x' | 'y'

/**
 * Smooth scrolling along one axis: wheel, mouse drag with inertia, arrow keys.
 * One rAF loop lerps the scroll position towards a target.
 */
export function useSmoothScroll(ref: RefObject<HTMLElement | null>, axis: Axis = 'x'): SmoothScroll {
  const st = useRef({ target: 0, current: 0, ease: 0.12, raf: 0, dragging: false, dragged: false })
  const api = useRef<SmoothScroll | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const s = st.current
    const X = axis === 'x'
    const pos = () => (X ? el.scrollLeft : el.scrollTop)
    const setPos = (v: number) => {
      if (X) el.scrollLeft = v
      else el.scrollTop = v
    }
    const view = () => (X ? el.clientWidth : el.clientHeight)
    const max = () => Math.max(0, X ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight)

    let lastFrame = 0
    const tick = (now: number) => {
      // frame-rate independent easing: `ease` is the fraction covered per 60fps frame
      const dt = lastFrame ? Math.min(64, now - lastFrame) : 16.7
      lastFrame = now
      const k = 1 - Math.pow(1 - s.ease, dt / 16.7)
      s.target = clamp(s.target, 0, max())
      s.current += (s.target - s.current) * k
      if (Math.abs(s.target - s.current) < 0.4) {
        s.current = s.target
        setPos(s.current)
        s.raf = 0
        return
      }
      setPos(s.current)
      s.raf = requestAnimationFrame(tick)
    }
    const sync = () => {
      if (!s.raf) s.current = s.target = pos()
    }
    const kick = () => {
      if (!s.raf) {
        lastFrame = 0
        s.raf = requestAnimationFrame(tick)
      }
    }
    const go =(target: number, ease: number) => {
      sync()
      s.ease = ease
      s.target = clamp(target, 0, max())
      kick()
    }

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return
      if ((e.target as HTMLElement).closest('[data-own-scroll]')) return
      e.preventDefault()
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view() : 1
      const d = X
        ? (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit
        : (e.deltaY || e.deltaX) * unit
      sync()
      go(s.target + d, 0.12)
    }

    let start = 0
    let startTarget = 0
    let last = 0
    let lastT = 0
    let vel = 0
    const coord = (e: PointerEvent) => (X ? e.clientX : e.clientY)

    const onMove = (e: PointerEvent) => {
      const d = coord(e) - start
      if (!s.dragged && Math.abs(d) > 5) {
        s.dragged = true
        el.classList.add('is-grabbing')
      }
      if (!s.dragged) return
      const now = performance.now()
      const dt = Math.max(1, now - lastT)
      vel = 0.8 * ((coord(e) - last) / dt) + 0.2 * vel
      last = coord(e)
      lastT = now
      s.ease = 0.32
      s.target = clamp(startTarget - d, 0, max())
      kick()
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      s.dragging = false
      el.classList.remove('is-grabbing')
      if (s.dragged) {
        if (performance.now() - lastT < 80) {
          s.ease = 0.07
          s.target = clamp(s.target - vel * 280, 0, max())
          kick()
        }
        // the click event fires right after pointerup; let it see `dragged` first
        setTimeout(() => (s.dragged = false), 0)
      }
    }
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.pointerType === 'touch') return
      if ((e.target as HTMLElement).closest('[data-no-drag]')) return
      sync()
      s.dragging = true
      s.dragged = false
      start = last = coord(e)
      startTarget = s.target
      lastT = performance.now()
      vel = 0
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp, { once: true })
    }
    const onClickCapture = (e: MouseEvent) => {
      if (s.dragged) {
        e.stopPropagation()
        e.preventDefault()
      }
    }
    const onScroll = () => {
      if (!s.raf && !s.dragging) s.current = s.target = pos()
    }
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[data-modal-open]')) return
      if ((e.target as HTMLElement).closest('input, textarea')) return
      const keys: Record<string, number> = X
        ? { ArrowRight: 0.4, ArrowLeft: -0.4 }
        : { ArrowDown: 0.35, ArrowUp: -0.35, PageDown: 0.85, PageUp: -0.85 }
      const f = keys[e.key]
      if (f === undefined) return
      e.preventDefault()
      go(s.target + f * view(), 0.1)
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('click', onClickCapture, true)
    el.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKey)

    api.current = {
      scrollTo: (p, ease = 0.09) => go(p, ease),
      scrollBy: (d) => {
        sync()
        go(s.target + d, 0.12)
      },
      wasDragged: () => s.dragged,
    }

    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('click', onClickCapture, true)
      el.removeEventListener('scroll', onScroll)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointermove', onMove)
    }
  }, [ref, axis])

  // stable facade so callers can hold onto it before the effect runs
  const facade = useRef<SmoothScroll>({
    scrollTo: (p, e) => api.current?.scrollTo(p, e),
    scrollBy: (d) => api.current?.scrollBy(d),
    wasDragged: () => api.current?.wasDragged() ?? false,
  })
  return facade.current
}
