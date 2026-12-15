"use client"

import { useContext, useEffect, useRef, type CSSProperties } from "react"
import { chipDenominations } from "@/lib/chips"
import { chipVars, ownerColour, visibleOwners } from "@/lib/chip-colour"
import { ChipColoursContext } from "./ChipColours"
import discStyles from "./ChipDisc.module.css"
import styles from "./ChipStack.module.css"

const MAX_DISCS = 7

interface ChipStackProps {
  balance: number
  delta?: number
  compact?: boolean
  owner?: string
  owners?: string[]
  className?: string
}

interface Disc {
  owner?: string
  value: number
}

function discsFor(balance: number, owner?: string, owners?: string[]) {
  if (owners?.length) {
    const value = Math.max(1, Math.round(balance / (owners.length || 1)))
    return owners.map((o): Disc => ({ owner: o, value }))
  }
  return chipDenominations(balance).flatMap(({ denom, count }) =>
    Array.from({ length: count }, (): Disc => ({ owner, value: denom })),
  )
}

const jitter = (i: number) => `${[0, 1, -1, 0.5, -0.5, 1, -1][i % 7]}px`

export function ChipStack({
  balance,
  delta,
  compact,
  owner,
  owners,
  className,
}: ChipStackProps) {
  const deltaRef = useRef<HTMLSpanElement>(null)
  const colours = useContext(ChipColoursContext)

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

  const discs = discsFor(balance, owner, owners)
  const shown: Disc[] = owners?.length
    ? visibleOwners(owners, MAX_DISCS).map((o) => ({
        owner: o,
        value: discs[0].value,
      }))
    : discs.slice(0, MAX_DISCS)
  const more = discs.length - shown.length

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
        {shown.map((disc, i) => (
          <span
            key={i}
            className={discStyles.disc}
            style={
              {
                ...chipVars(ownerColour(disc.owner, colours)),
                "--jx": jitter(i),
              } as CSSProperties
            }
          >
            <span className={discStyles.value}>
              {!compact && i === shown.length - 1 ? disc.value : null}
            </span>
          </span>
        ))}
        {more > 0 && <span className={styles.more}>+{more}</span>}
      </span>
      <span className={styles.label}>{balance}</span>
    </span>
  )
}
