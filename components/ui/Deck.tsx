"use client"

import { useId, useState } from "react"
import clsx from "clsx"
import { HOURS_DECK, MAX_CUSTOM, cardFace, isCustomValue } from "@/lib/cards"
import type { SuitPalette } from "@/lib/player-suit"
import type { Unit } from "@/lib/types"
import { PlayingCard } from "./PlayingCard"
import { Button } from "./Button"
import styles from "./Deck.module.css"
import utilStyles from "@/styles/utilities.module.css"

const DECKS = {
  hours: HOURS_DECK,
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
  suit?: SuitPalette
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
  suit,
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
    if (!isCustomValue(custom)) return
    onChange?.(String(Number(custom)))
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
                suit={value === v ? suit : undefined}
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
            max={MAX_CUSTOM}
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
            disabled={!isCustomValue(custom)}
            onClick={useCustom}
          >
            Use custom
          </Button>
        </div>
      )}
    </fieldset>
  )
}
