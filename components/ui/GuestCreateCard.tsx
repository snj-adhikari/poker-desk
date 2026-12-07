"use client"

import type { FormEvent } from "react"
import Image from "next/image"

import { Button } from "./Button"
import { Input } from "./Input"
import styles from "./GuestCard.module.css"

type Props = {
  needsName: boolean
  name: string
  tableName: string
  onNameChange: (value: string) => void
  onTableNameChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  pending?: boolean
  error?: string
}

export function GuestCreateCard({
  needsName,
  name,
  tableName,
  onNameChange,
  onTableNameChange,
  onSubmit,
  pending,
  error,
}: Props) {
  return (
    <section className={styles.card} data-theme="felt" data-mode="dark">
      <Image src="/brand/poker-arena-mark.svg" width={56} height={56} alt="" />
      <h1>Create a table</h1>
      <p>No account needed. Share your table link when you&apos;re ready.</p>
      <form className={styles.form} onSubmit={onSubmit}>
        {needsName && (
          <Input
            label="Your name"
            hint="2 to 24 characters"
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            autoComplete="nickname"
            minLength={2}
            maxLength={24}
            required
          />
        )}
        <Input
          label="Table name"
          value={tableName}
          onChange={(event) => onTableNameChange(event.target.value)}
          minLength={2}
          maxLength={60}
          required
        />
        {needsName && (
          <p>Keep this browser session to return as the dealer.</p>
        )}
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={pending}>
          {pending ? "Creating table…" : "Create table"}
        </Button>
      </form>
    </section>
  )
}
