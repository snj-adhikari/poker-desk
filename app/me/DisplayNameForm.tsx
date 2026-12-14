"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { saveDisplayName } from "./actions"
import styles from "./DisplayNameForm.module.css"

interface Props {
  currentName: string
}

export function DisplayNameForm({ currentName }: Props) {
  const [value, setValue] = useState(currentName)
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  )
  const [error, setError] = useState<string>()

  const trimmed = value.trim()
  const changed = trimmed !== currentName
  const valid = trimmed.length >= 1 && trimmed.length <= 40

  async function save() {
    if (!valid || !changed) return
    setStatus("saving")
    setError(undefined)
    const result = await saveDisplayName(value)
    if (result.error) {
      setError(result.error)
      setStatus("error")
    } else {
      setStatus("saved")
    }
  }

  return (
    <section className={styles.section}>
      <h2>Display name</h2>
      <div className={styles.row}>
        <label htmlFor="display-name" className={styles.label}>
          Name
        </label>
        <input
          id="display-name"
          type="text"
          className={styles.input}
          value={value}
          maxLength={40}
          onChange={(e) => {
            setValue(e.target.value)
            setStatus("idle")
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={status === "saving" || !valid || !changed}
          onClick={save}
        >
          {status === "saving" ? "Saving…" : "Save"}
        </Button>
      </div>
      {status === "saved" && <p role="status">Name saved.</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
