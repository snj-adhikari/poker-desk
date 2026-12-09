"use client"

import { useId, useState } from "react"
import clsx from "clsx"
import { cardFace } from "@/lib/cards"
import type { Unit } from "@/lib/types"
import { PlayingCard } from "./PlayingCard"
import { Button } from "./Button"
import styles from "./Deck.module.css"
import utilStyles from "@/styles/utilities.module.css"

const DECKS = {
  hours: [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "13",
    "15",
    "16",
    "21",
    "34",
    "?",
    "coffee",
  ],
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
  const customId = useId()
  const [custom, setCustom] = useState("")
  const currentValues =
    unit === "hours" ? [...new Set([...DECKS.hours, ...values])] : values
  const shownValues =
    value && /^\d+(\.\d+)?$/.test(value) && !currentValues.includes(value)
      ? [...currentValues, value]
      : currentValues

  function useCustom() {
    const number = Number(custom)
    if (!Number.isFinite(number) || number <= 0) return
    onChange?.(String(number))
    setCustom("")
  }

  return (
    <fieldset className={clsx(styles.root, className)} disabled={disabled}>
      <legend className={styles.legend}>
        {legend ?? `Your estimate (${unit})`}
      </legend>
      <div className={styles.row}>
        {shownValues.map((v, i) => (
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
      {deck === "hours" && unit === "hours" && (
        <div className={styles.custom}>
          <label htmlFor={customId}>Custom hours</label>
          <input
            id={customId}
            type="number"
            min="0.5"
            max="999"
            step="0.5"
            inputMode="decimal"
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
            className={styles.customInput}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={!custom || Number(custom) <= 0}
            onClick={useCustom}
          >
            Use custom
          </Button>
        </div>
      )}
    </fieldset>
  )
}
