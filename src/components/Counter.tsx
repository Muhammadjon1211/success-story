import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect } from 'react'

/** Number that rolls from its previous value to the new one. */
export function Counter({ value, duration = 1.1, suffix = '' }: { value: number; duration?: number; suffix?: string }) {
  const mv = useMotionValue(0)
  const text = useTransform(mv, (v) => `${Math.round(v).toLocaleString()}${suffix}`)
  useEffect(() => {
    const c = animate(mv, value, { duration, ease: [0.16, 1, 0.3, 1] })
    return () => c.stop()
  }, [mv, value, duration])
  return <motion.span className="tabular">{text}</motion.span>
}
