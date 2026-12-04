"use client"

import Link from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { authClient } from "@/lib/auth-client"
import styles from "../auth.module.css"

const MIN_PASSWORD = 8
const INVALID = "This reset link is invalid or has expired."

type Errors = { password?: string; confirm?: string; token?: string }

export function ResetPasswordForm({ token }: { token?: string }) {
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState<Errors>(token ? {} : { token: INVALID })

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newPassword = String(form.get("password"))
    if (newPassword.length < MIN_PASSWORD) {
      setErrors({ password: `Use at least ${MIN_PASSWORD} characters.` })
      return
    }
    if (newPassword !== form.get("confirm")) {
      setErrors({ confirm: "Passwords don't match." })
      return
    }
    setPending(true)
    setErrors({})
    const { error } = await authClient.resetPassword({ newPassword, token })
    setPending(false)
    if (!error) setDone(true)
    else if (error.code === "INVALID_TOKEN") setErrors({ token: INVALID })
    else setErrors({ password: error.message ?? "Couldn't reset password." })
  }

  if (done || errors.token) {
    return (
      <>
        <p className={styles.note} role={done ? "status" : "alert"}>
          {done ? "Your password has been reset." : errors.token}
        </p>
        <div className={styles.links}>
          <Link href={done ? "/sign-in" : "/forgot-password"}>
            {done ? "Sign in" : "Request a new link"}
          </Link>
        </div>
      </>
    )
  }

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <Input
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
        hint={`At least ${MIN_PASSWORD} characters.`}
        error={errors.password}
      />
      <Input
        label="Confirm password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirm}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : "Reset password"}
      </Button>
    </form>
  )
}
