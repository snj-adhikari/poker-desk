import type { Metadata } from "next"
import { Suspense } from "react"
import { NameForm } from "@/app/_components/NameForm"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { requireUser } from "@/lib/session"
import { createSpace } from "@/lib/spaces/actions"
import { listMySpaces } from "@/lib/spaces/queries"
import styles from "../shell.module.css"

export const metadata: Metadata = { title: "Spaces · Poker Arena" }

export default function SpacesPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>My spaces</h1>
        <NameForm
          action={createSpace}
          trigger="Create space"
          title="Create a space"
          label="Space name"
          hint="Your team or squad"
          maxLength={40}
        />
      </header>
      <Suspense fallback={<p className={styles.muted}>Loading spaces…</p>}>
        <SpaceList />
      </Suspense>
    </main>
  )
}

async function SpaceList() {
  const user = await requireUser("/spaces")
  const spaces = await listMySpaces(user.id)

  if (!spaces.length)
    return (
      <p className={styles.muted}>
        No spaces yet. Create one for your team to start a table.
      </p>
    )

  return (
    <ul className={styles.list}>
      {spaces.map((s) => (
        <li key={s.id} className={styles.row}>
          <div className={styles.grow}>
            <h2>{s.name}</h2>
            <p className={styles.muted}>
              {s.memberCount} {s.memberCount === 1 ? "member" : "members"}
            </p>
          </div>
          <Badge tone={s.role === "admin" ? "success" : "neutral"}>
            {s.role === "admin" ? "Admin" : "Member"}
          </Badge>
          <Button href={`/s/${s.slug}`} variant="secondary">
            Open
          </Button>
        </li>
      ))}
    </ul>
  )
}
