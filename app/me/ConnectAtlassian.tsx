"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/Button"
import { authClient } from "@/lib/auth-client"
import { PENDING_LINK_KEY, socialErrorCallbackURL } from "@/lib/social-error"

async function startLink() {
  try {
    const result = await authClient.linkSocial({
      provider: "atlassian",
      callbackURL: "/me?linked=atlassian",
      errorCallbackURL: socialErrorCallbackURL("atlassian"),
    })
    return !result.error
  } catch {
    return false
  }
}

export function ConnectAtlassian() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function connect() {
    setPending(true)
    setError(false)
    if (await startLink()) return
    setPending(false)
    setError(true)
  }

  useEffect(() => {
    const queued = sessionStorage.getItem(PENDING_LINK_KEY)
    if (!queued) return
    sessionStorage.removeItem(PENDING_LINK_KEY)
    const [provider, queuedAt] = queued.split(":")
    if (provider !== "atlassian" || !(Date.now() - Number(queuedAt) < 600_000))
      return
    void startLink().then((started) => started || setError(true))
  }, [])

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
