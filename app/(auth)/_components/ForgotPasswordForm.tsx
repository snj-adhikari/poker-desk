"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { authClient } from "@/lib/auth-client"
import styles from "../auth.module.css"

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    await authClient.requestPasswordReset({
      email: String(form.get("email")),
      redirectTo: "/reset-password",
    })
    setSent(true)
  }

  if (sent) {
    return (
      <p className={styles.note} role="status">
        If an account exists for that email, we&apos;ve sent a link to reset the
        password.
      </p>
    )
  }

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  )
}
