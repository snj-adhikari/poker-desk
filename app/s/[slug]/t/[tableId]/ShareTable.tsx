"use client"

import { useState, useTransition } from "react"

import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { createShareLink } from "@/lib/tables/share-actions"
import styles from "./table.module.css"

export function ShareTable({
  slug,
  tableId,
  visibility,
}: {
  slug: string
  tableId: string
  visibility: "invite" | "public"
}) {
  const [link, setLink] = useState("")
  const [error, setError] = useState("")
  const [pending, startTransition] = useTransition()

  function createLink() {
    setError("")
    startTransition(async () => {
      const result = await createShareLink(slug, tableId)
      if (result.error) {
        setError(result.error)
        return
      }
      if (result.token) setLink(`${location.origin}/r/${result.token}`)
    })
  }

  return (
    <section className={styles.share} aria-label="Share table">
      <p>
        {visibility === "invite" && !link
          ? "Creating a link makes this table visible to everyone in the space and anyone with the link."
          : "Creating a new link replaces the previous link."}
      </p>
      <Button onClick={createLink} disabled={pending}>
        {pending ? "Creating link…" : "Create public link"}
      </Button>
      {link && (
        <Input
          label="Table link"
          value={link}
          readOnly
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
