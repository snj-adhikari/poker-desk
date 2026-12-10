"use client"

import { useRouter } from "next/navigation"
import type { Route } from "next"
import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { authClient } from "@/lib/auth-client"
import styles from "../auth.module.css"

export function SignInForm({ callbackURL }: { callbackURL: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError(undefined)
    const { error } = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
    })
    if (error) {
      setPending(false)
      setError(
        error.code === "INVALID_EMAIL_OR_PASSWORD"
          ? "That email and password don't match. Check them or reset your password."
          : (error.message ?? "Couldn't sign in. Try again."),
      )
      return
    }
    router.replace(callbackURL as Route)
    router.refresh()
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
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={error}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  )
}
