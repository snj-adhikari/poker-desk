"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { toast } from "@/components/ui/Toast"
import { authClient } from "@/lib/auth-client"
import type { SocialProvider } from "@/lib/auth"
import styles from "./SignInButtons.module.css"

const LABELS: Record<SocialProvider, string> = {
  google: "Google",
  github: "GitHub",
  microsoft: "Microsoft",
  atlassian: "Atlassian",
}

interface SignInButtonsProps {
  providers: SocialProvider[]
  callbackURL?: string
  fallbackLink?: boolean
}

export function SignInButtons({
  providers,
  callbackURL = "/",
  fallbackLink = true,
}: SignInButtonsProps) {
  const [pending, setPending] = useState<SocialProvider | null>(null)

  if (providers.length === 0) {
    return fallbackLink ? (
      <div className={styles.list}>
        <Button href="/sign-in" size="lg">
          Sign in
        </Button>
      </div>
    ) : null
  }

  async function signIn(provider: SocialProvider) {
    setPending(provider)
    const { error } = await authClient.signIn.social({ provider, callbackURL })
    if (error) {
      setPending(null)
      toast.error(error.message ?? `Couldn't sign in with ${LABELS[provider]}`)
    }
  }

  return (
    <div className={styles.list}>
      {providers.map((p) => (
        <Button
          key={p}
          variant="secondary"
          size="lg"
          disabled={pending !== null}
          onClick={() => signIn(p)}
        >
          {pending === p ? "Redirecting…" : `Continue with ${LABELS[p]}`}
        </Button>
      ))}
    </div>
  )
}
