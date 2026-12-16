"use client"

import { useState, useTransition, type FormEvent } from "react"

import { GuestJoinCard } from "@/components/ui/GuestJoinCard"
import { needsDisplayName } from "@/lib/profile/name"
import { authClient } from "@/lib/auth-client"
import { joinSharedTable } from "@/lib/tables/share-actions"

export function JoinForm({
  token,
  tableName,
  signedIn,
  anonymous,
}: {
  token: string
  tableName: string
  signedIn: boolean
  anonymous: boolean
}) {
  const [name, setName] = useState("")
  const [error, setError] = useState<string>()
  const [hasSession, setHasSession] = useState(signedIn)
  const [pending, startTransition] = useTransition()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(undefined)
    startTransition(async () => {
      if (!hasSession) {
        const result = await authClient.signIn.anonymous()
        if (result.error) {
          setError(result.error.message ?? "Could not start a guest session")
          return
        }
        setHasSession(true)
      }
      const result = await joinSharedTable(token, name)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <GuestJoinCard
      tableName={tableName}
      needsName={needsDisplayName(signedIn ? { isAnonymous: anonymous } : null)}
      name={name}
      onNameChange={setName}
      onSubmit={submit}
      pending={pending}
      error={error}
    />
  )
}
