"use client"

import { useState } from "react"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { Chip } from "@/components/ui/Chip"
import { Input } from "@/components/ui/Input"
import { AVATAR_STYLES, ME, members } from "@/lib/mock"
import styles from "../shell.module.css"

const me = members.find((m) => m.userId === ME)!

export function AvatarPicker() {
  const [name, setName] = useState(me.name)
  const [style, setStyle] = useState(me.avatarStyle)
  const [roll, setRoll] = useState(0)
  const seed = `${me.avatarSeed}-${style}-${roll}`

  return (
    <section className={styles.section} aria-label="Profile">
      <div className={styles.wrap}>
        <Avatar seed={seed} name={`${name}'s avatar`} size="xl" />
        <Button variant="secondary" onClick={() => setRoll(roll + 1)}>
          Re-roll avatar
        </Button>
      </div>
      <div className={styles.wrap} role="group" aria-label="Avatar style">
        {AVATAR_STYLES.map((s) => (
          <Chip key={s} selected={s === style} onClick={() => setStyle(s)}>
            {s}
          </Chip>
        ))}
      </div>
      <Input
        label="Display name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <p className={styles.muted}>Demo only, changes are not saved.</p>
    </section>
  )
}
