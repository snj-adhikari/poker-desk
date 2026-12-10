"use client"

import { useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/Button"
import { toast } from "@/components/ui/Toast"
import { authClient } from "@/lib/auth-client"
import type { SocialProvider } from "@/lib/auth"
import { safeCallbackURL } from "@/lib/safe-callback"
import { PROVIDER_LABELS, socialErrorCallbackURL } from "@/lib/social-error"
import styles from "./SignInButtons.module.css"

interface SignInButtonsProps {
  providers: SocialProvider[]
  callbackURL?: string
  fallbackLink?: boolean
  appearance?: "list" | "icons"
  preview?: boolean
}

export function SignInButtons({
  providers,
  callbackURL = "/",
  fallbackLink = true,
  appearance = "list",
  preview = false,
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
    if (preview) return
    setPending(provider)
    const target = safeCallbackURL(callbackURL)
    const errorCallbackURL = socialErrorCallbackURL(provider, target)
    const { error } = await authClient.signIn.social({
      provider,
      callbackURL: target,
      errorCallbackURL,
    })
    if (error) {
      setPending(null)
      toast.error(
        error.message ?? `Couldn't sign in with ${PROVIDER_LABELS[provider]}`,
      )
    }
  }

  return (
    <>
      <div className={appearance === "icons" ? styles.icons : styles.list}>
        {providers.map((p) => (
          <Button
            key={p}
            variant="secondary"
            size="lg"
            className={
              appearance === "icons" && p !== "microsoft"
                ? styles.circle
                : undefined
            }
            aria-label={`Continue with ${PROVIDER_LABELS[p]}`}
            title={`Continue with ${PROVIDER_LABELS[p]}`}
            disabled={pending !== null}
            onClick={() => signIn(p)}
          >
            {appearance === "icons" && p !== "microsoft" ? (
              <Image
                src={`/brand/social/${p}.svg`}
                alt=""
                width={24}
                height={24}
              />
            ) : pending === p ? (
              "Redirecting…"
            ) : (
              `Continue with ${PROVIDER_LABELS[p]}`
            )}
          </Button>
        ))}
      </div>
      {appearance === "icons" && pending && (
        <p role="status" className={styles.status}>
          Redirecting to {PROVIDER_LABELS[pending]}…
        </p>
      )}
    </>
  )
}
