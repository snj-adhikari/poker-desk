"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { displayNameSchema } from "@/lib/profile/name"
import { saveDisplayName } from "./actions"
import styles from "./DisplayNameForm.module.css"

interface Props {
  currentName: string
}

export function DisplayNameForm({ currentName }: Props) {
  const [value, setValue] = useState(currentName)
  const [savedName, setSavedName] = useState(currentName)
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  )
  const [error, setError] = useState<string>()

  const parsed = displayNameSchema.safeParse(value)
  const changed = parsed.success && parsed.data !== savedName

  async function save() {
    if (!parsed.success || !changed) return
    setStatus("saving")
    setError(undefined)
    const result = await saveDisplayName(value)
    if (result.error) {
      setError(result.error)
      setStatus("error")
    } else {
      setSavedName(parsed.data)
      setStatus("saved")
    }
  }

  return (
    <section className={styles.section} aria-labelledby="display-name-heading">
      <h2 id="display-name-heading">Display name</h2>
      <p className={styles.hint}>
        Shown at every table. We never ask for it again once it is saved.
      </p>
      <form
        className={styles.row}
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <Input
          label="Name"
          hint="2 to 40 characters"
          className={styles.field}
          value={value}
          maxLength={40}
          autoComplete="nickname"
          error={error}
          onChange={(e) => {
            setValue(e.target.value)
            setStatus("idle")
          }}
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={status === "saving" || !changed}
        >
          {status === "saving" ? "Saving…" : "Save name"}
        </Button>
      </form>
      <p role="status" className={styles.hint}>
        {status === "saved" ? "Name saved." : ""}
      </p>
    </section>
  )
}
