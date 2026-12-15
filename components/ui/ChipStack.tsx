"use client"

import { useEffect, useRef } from "react"
import { chipDenominations } from "@/lib/chips"
import styles from "./ChipStack.module.css"

export const CHIP_COLOURS: Record<number, { bg: string; border: string }> = {
  100: { bg: "#1a1a1a", border: "#444" },
  25: { bg: "#2d7a2d", border: "#1a4a1a" },
  5: { bg: "#c0392b", border: "#7b241c" },
  1: { bg: "#e8e8e8", border: "#aaa" },
}

interface ChipStackProps {
  balance: number
  delta?: number
  compact?: boolean
  className?: string
}

export function ChipStack({
  balance,
  delta,
  compact,
  className,
}: ChipStackProps) {
  const deltaRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = deltaRef.current
    if (!el || delta === undefined || delta === 0) return
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
    if (!reduced) return
    const timer = setTimeout(() => {
      el.style.display = "none"
    }, 2000)
    return () => clearTimeout(timer)
  }, [delta])

  const breakdown = chipDenominations(balance)
  const discs: { denom: number }[] = []
  for (const { denom, count } of breakdown) {
    for (let i = 0; i < count; i++) discs.push({ denom })
  }
  const visible = discs.slice(0, 7)
  const overflow = discs.length > 7

  return (
    <span
      className={[styles.root, compact && styles.compact, className]
        .filter(Boolean)
        .join(" ")}
    >
      {delta !== undefined && delta !== 0 && (
        <span
          ref={deltaRef}
          className={[styles.delta, delta > 0 ? styles.win : styles.loss].join(
            " ",
          )}
        >
          {delta > 0 ? "+" : ""}
          {delta}
        </span>
      )}
      <span className={styles.stack} aria-hidden="true">
        {visible.map((disc, i) => (
          <span
            key={i}
            className={styles.disc}
            style={{
              background: CHIP_COLOURS[disc.denom].bg,
              borderColor: CHIP_COLOURS[disc.denom].border,
            }}
          />
        ))}
        {overflow && (
          <span className={[styles.disc, styles.overflow].join(" ")}>…</span>
        )}
      </span>
      <span className={styles.label}>{balance}</span>
    </span>
  )
}
