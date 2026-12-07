"use client"

import type { FormEvent } from "react"
import Image from "next/image"

import { Button } from "./Button"
import { Input } from "./Input"
import styles from "./GuestJoinCard.module.css"

type Props = {
  tableName: string
  needsName: boolean
  name: string
  onNameChange: (name: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  pending?: boolean
  error?: string
}

export function GuestJoinCard({
  tableName,
  needsName,
  name,
  onNameChange,
  onSubmit,
  pending,
  error,
}: Props) {
  return (
    <section className={styles.card} data-theme="felt" data-mode="dark">
      <Image src="/brand/poker-arena-mark.svg" width={56} height={56} alt="" />
      <h1>Take a seat</h1>
      <p>You&apos;re invited to {tableName}.</p>
      <form className={styles.form} onSubmit={onSubmit}>
        {needsName && (
          <Input
            label="Display name"
            hint="2 to 24 characters"
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            autoComplete="nickname"
            minLength={2}
            maxLength={24}
            required
          />
        )}
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={pending}>
          {pending ? "Joining…" : "Join table"}
        </Button>
      </form>
    </section>
  )
}
