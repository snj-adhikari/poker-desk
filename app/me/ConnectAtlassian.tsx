"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/Button"
import { authClient } from "@/lib/auth-client"
import { PENDING_LINK_KEY, socialErrorCallbackURL } from "@/lib/social-error"
import styles from "./ConnectAtlassian.module.css"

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

interface Props {
  isConnected?: boolean
}

export function ConnectAtlassian({ isConnected = false }: Props) {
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
    if (isConnected) return
    const queued = sessionStorage.getItem(PENDING_LINK_KEY)
    if (!queued) return
    sessionStorage.removeItem(PENDING_LINK_KEY)
    const [provider, queuedAt] = queued.split(":")
    if (provider !== "atlassian" || !(Date.now() - Number(queuedAt) < 600_000))
      return
    void startLink().then((started) => started || setError(true))
  }, [isConnected])

  return (
    <section className={styles.section}>
      <h2>Atlassian sign-in</h2>
      <p>
        Connect an Atlassian account with the same email to sign in with it.
      </p>
      <div>
        <Button onClick={connect} disabled={pending || isConnected}>
          {isConnected
            ? "Connected"
            : pending
              ? "Redirecting…"
              : "Connect Atlassian"}
        </Button>
      </div>
      {error && (
        <p role="alert">Couldn&apos;t connect Atlassian. Please try again.</p>
      )}
    </section>
  )
}
