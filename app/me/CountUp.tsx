"use client"

import { useEffect, useRef } from "react"

interface CountUpProps {
  value: number
  durationMs?: number
}

export function CountUp({ value, durationMs = 900 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || value === 0) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      const eased = 1 - (1 - t) ** 3
      el.textContent = String(Math.round(value * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      el.textContent = String(value)
    }
  }, [value, durationMs])

  return <span ref={ref}>{value}</span>
}
