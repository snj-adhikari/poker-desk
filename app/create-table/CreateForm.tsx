"use client"

import { useState, useTransition, type FormEvent } from "react"

import { GuestCreateCard } from "@/components/ui/GuestCreateCard"
import { needsDisplayName } from "@/lib/profile/name"
import { authClient } from "@/lib/auth-client"
import { createGuestTable } from "@/lib/tables/create-guest-table"

export function CreateForm({
  signedIn,
  anonymous,
}: {
  signedIn: boolean
  anonymous: boolean
}) {
  const [name, setName] = useState("")
  const [tableName, setTableName] = useState("")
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
      const result = await createGuestTable(name, tableName)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <GuestCreateCard
      needsName={needsDisplayName(signedIn ? { isAnonymous: anonymous } : null)}
      name={name}
      tableName={tableName}
      onNameChange={setName}
      onTableNameChange={setTableName}
      onSubmit={submit}
      pending={pending}
      error={error}
    />
  )
}
