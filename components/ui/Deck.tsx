"use client"

import { useId } from "react"
import clsx from "clsx"
import { cardFace } from "@/lib/cards"
import type { Unit } from "@/lib/types"
import { PlayingCard } from "./PlayingCard"
import styles from "./Deck.module.css"
import utilStyles from "@/styles/utilities.module.css"

const DECKS = {
  hours: ["1", "2", "3", "5", "8", "13", "21", "34", "?", "coffee"],
  fibonacci: ["0", "1", "2", "3", "5", "8", "13", "21", "34", "?"],
}

interface DeckProps {
  deck?: keyof typeof DECKS
  values?: string[]
  value?: string
  onChange?: (value: string) => void
  name?: string
  legend?: string
  unit?: Unit
  disabled?: boolean
  className?: string
}

export function Deck({
  deck = "hours",
  values = DECKS[deck],
  value,
  onChange,
  name,
  legend,
  unit = deck === "hours" ? "hours" : "points",
  disabled,
  className,
}: DeckProps) {
  const autoName = useId()
  return (
    <fieldset className={clsx(styles.root, className)} disabled={disabled}>
      <legend className={styles.legend}>
        {legend ?? `Your estimate (${unit})`}
      </legend>
      <div className={styles.row}>
        {values.map((v, i) => (
          <label key={v} className={styles.option}>
            <input
              type="radio"
              name={name ?? autoName}
              value={v}
              checked={value === v}
              onChange={() => onChange?.(v)}
              aria-label={cardFace(v, unit).ariaLabel}
              className={clsx(styles.input, utilStyles.visuallyHidden)}
            />
            <span
              className={styles.card}
              style={{ "--i": i } as React.CSSProperties}
            >
              <PlayingCard
                value={v}
                unit={unit}
                size="sm"
                state={value === v ? "selected" : "default"}
              />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
