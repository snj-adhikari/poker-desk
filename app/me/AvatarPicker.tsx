"use client"

import { useState, useTransition } from "react"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { Chip } from "@/components/ui/Chip"
import { AVATAR_STYLES, avatarSelectionSchema } from "@/lib/avatar"
import { saveAvatar } from "./actions"
import styles from "../shell.module.css"
import pickerStyles from "./avatar-picker.module.css"

export function AvatarPicker({
  name,
  seed: initialSeed,
  style: initialStyle,
}: {
  name: string
  seed: string
  style: string | null
}) {
  const initial = avatarSelectionSchema.safeParse({
    seed: initialSeed,
    style: initialStyle,
  })
  const [seed, setSeed] = useState(
    initialSeed.length <= 128 && initialSeed.trim() ? initialSeed : "player",
  )
  const [style, setStyle] = useState<(typeof AVATAR_STYLES)[number]>(
    initial.success ? initial.data.style : "adventurer",
  )
  const [saved, setSaved] = useState(initial.success ? initial.data : null)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()
  const changed = !saved || saved.seed !== seed || saved.style !== style

  function save() {
    setError("")
    setMessage("")
    const selection = { seed, style }
    startTransition(async () => {
      try {
        const result = await saveAvatar(selection)
        if (result.error) setError(result.error)
        else {
          setSaved(selection)
          setMessage("Avatar saved.")
        }
      } catch {
        setError("Avatar could not be saved. Try again.")
      }
    })
  }

  return (
    <section className={styles.section} aria-label="Profile">
      <div className={styles.wrap}>
        <Avatar seed={seed} style={style} name={`${name}'s avatar`} size="xl" />
        <div>
          <strong>{name}</strong>
          <p className={styles.muted}>Your avatar appears at the table.</p>
        </div>
      </div>
      <fieldset className={pickerStyles.styles} disabled={pending}>
        <legend>Avatar style</legend>
        <div className={`${styles.wrap} ${pickerStyles.choices}`}>
          {AVATAR_STYLES.map((s) => (
            <Chip
              key={s}
              selected={s === style}
              onClick={() => {
                setStyle(s)
                setMessage("")
                setError("")
              }}
            >
              {s}
            </Chip>
          ))}
        </div>
      </fieldset>
      <p className={styles.muted}>
        Choose a style and re-roll to find a look. Saving replaces any previous
        custom avatar options.
      </p>
      <p className={styles.muted}>
        Avatars by <a href="https://www.dicebear.com">DiceBear</a>.{" "}
        <a href="https://www.figma.com/community/file/1184595184137881796">
          Adventurer
        </a>{" "}
        by Lisa Wischofsky and{" "}
        <a href="https://www.figma.com/community/file/968125295144990435">
          Fun Emoji
        </a>{" "}
        by Davis Uche, both{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
      </p>
      <div className={`${styles.wrap} ${pickerStyles.actions}`}>
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => {
            setSeed(crypto.randomUUID())
            setMessage("")
            setError("")
          }}
        >
          Re-roll avatar
        </Button>
        <Button disabled={pending || !changed} onClick={save}>
          {pending ? "Saving…" : "Save avatar"}
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      <p role="status" className={styles.muted}>
        {message}
      </p>
    </section>
  )
}
