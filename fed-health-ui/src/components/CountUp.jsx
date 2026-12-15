import { useEffect, useState } from 'react'

// Counts up to a number. Shows the final value straight away if the user prefers reduced motion.
export default function CountUp({ value, decimals = 0, prefix = '', suffix = '' }) {
  const [shown, setShown] = useState(0)

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setShown(value); return }
    let frame
    const start = performance.now()
    const duration = 900
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setShown(value * eased)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <span className="num">{prefix}{shown.toFixed(decimals)}{suffix}</span>
}