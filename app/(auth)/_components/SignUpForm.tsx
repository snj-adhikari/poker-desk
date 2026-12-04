"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { authClient } from "@/lib/auth-client"
import styles from "../auth.module.css"

const MIN_PASSWORD = 8

type Errors = { email?: string; password?: string; name?: string }

export function SignUpForm() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = String(form.get("password"))
    if (password.length < MIN_PASSWORD) {
      setErrors({ password: `Use at least ${MIN_PASSWORD} characters.` })
      return
    }
    setPending(true)
    setErrors({})
    const { error } = await authClient.signUp.email({
      name: String(form.get("name")).trim(),
      email: String(form.get("email")),
      password,
    })
    if (error) {
      setPending(false)
      const message = error.message ?? "Couldn't create your account."
      setErrors(
        error.code?.includes("PASSWORD")
          ? { password: message }
          : { email: message },
      )
      return
    }
    router.replace("/")
    router.refresh()
  }

  return (
    <form className={styles.form} onSubmit={onSubmit}>
      <Input
        label="Name"
        name="name"
        autoComplete="name"
        required
        error={errors.name}
      />
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={errors.email}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
        hint={`At least ${MIN_PASSWORD} characters.`}
        error={errors.password}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  )
}
