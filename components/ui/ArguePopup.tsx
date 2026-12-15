"use client"

import { useState } from "react"
import { Button } from "./Button"
import { Input } from "./Input"
import styles from "./ArguePopup.module.css"

interface Props {
  deck: string[]
  unit: "hours" | "points"
  currentValue?: string
  myArgue?: string
  argueClosed: boolean
  isDealer: boolean
  pending: boolean
  onSubmit: (value: string) => void
  onClose: () => void
}

export function ArguePopup({
  deck,
  unit,
  currentValue,
  myArgue,
  argueClosed,
  isDealer,
  pending,
  onSubmit,
  onClose,
}: Props) {
  const [custom, setCustom] = useState("")
  const numeric = deck.filter(
    (v) => Number.isFinite(Number(v)) && Number(v) > 0,
  )
  const nonNumeric = deck.filter(
    (v) => !Number.isFinite(Number(v)) || Number(v) <= 0,
  )
  const selected = myArgue ?? currentValue

  if (argueClosed) {
    return (
      <div className={styles.root} role="dialog" aria-label="Argue">
        <p className={styles.closed}>Argue phase closed.</p>
        {isDealer && (
          <Button
            size="sm"
            variant="secondary"
            onClick={onClose}
            disabled={pending}
          >
            Done
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className={styles.root} role="dialog" aria-label="Argue">
      <p className={styles.prompt}>Re-vote or stay with your card.</p>
      <div className={styles.grid} role="group" aria-label="Pick a card">
        {numeric.map((v) => (
          <button
            key={v}
            type="button"
            className={styles.card}
            aria-pressed={selected === v}
            disabled={pending}
            onClick={() => onSubmit(v)}
          >
            {v}
          </button>
        ))}
        {nonNumeric.map((v) => (
          <button
            key={v}
            type="button"
            className={styles.card}
            aria-pressed={selected === v}
            disabled={pending}
            onClick={() => onSubmit(v)}
          >
            {v}
          </button>
        ))}
      </div>
      {unit === "hours" && (
        <form
          className={styles.custom}
          onSubmit={(e) => {
            e.preventDefault()
            const n = Number(custom)
            if (n > 0 && n <= 999) onSubmit(String(n))
          }}
        >
          <Input
            label="Custom hours"
            type="number"
            min="0.5"
            max="999"
            step="0.5"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={pending || !custom}
          >
            Use
          </Button>
        </form>
      )}
      <div className={styles.actions}>
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => onSubmit("stay")}
        >
          Stay
        </Button>
        {isDealer && (
          <Button variant="ghost" disabled={pending} onClick={onClose}>
            Close argue
          </Button>
        )}
      </div>
    </div>
  )
}
