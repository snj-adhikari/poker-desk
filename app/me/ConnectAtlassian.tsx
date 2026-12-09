"use client"

import { useState } from "react"
import { Button } from "@/components/ui/Button"
import { authClient } from "@/lib/auth-client"
import { socialErrorCallbackURL } from "@/lib/social-error"

export function ConnectAtlassian() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function connect() {
    setPending(true)
    setError(false)
    try {
      const result = await authClient.linkSocial({
        provider: "atlassian",
        callbackURL: "/me?linked=atlassian",
        errorCallbackURL: socialErrorCallbackURL("atlassian"),
      })
      if (!result.error) return
    } catch {}
    setPending(false)
    setError(true)
  }

  return (
    <section>
      <h2>Atlassian sign-in</h2>
      <p>
        Connect an Atlassian account with the same email to sign in with it.
      </p>
      <Button onClick={connect} disabled={pending}>
        {pending ? "Redirecting…" : "Connect Atlassian"}
      </Button>
      {error && (
        <p role="alert">Couldn’t connect Atlassian. Please try again.</p>
      )}
    </section>
  )
}
