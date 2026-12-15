import type { Metadata } from "next"
import clsx from "clsx"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { NameForm } from "@/app/_components/NameForm"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { requireUser } from "@/lib/session"
import { createTable, renameSpace, renameTable } from "@/lib/spaces/actions"
import { getSpaceBySlug, listMembers, listTables } from "@/lib/spaces/queries"
import styles from "../../shell.module.css"

type Props = { params: Promise<{ slug: string }> }

export const metadata: Metadata = { title: "Space · Poker Arena" }

export default function LobbyPage({ params }: Props) {
  return (
    <main className={styles.page}>
      <Suspense fallback={<p className={styles.muted}>Loading space…</p>}>
        <Lobby params={params} />
      </Suspense>
    </main>
  )
}

async function Lobby({ params }: Props) {
  const { slug } = await params
  const user = await requireUser(`/s/${slug}`)
  const found = await getSpaceBySlug(slug, user.id)
  if (!found) notFound()
  const [members, tables] = await Promise.all([
    listMembers(found.id),
    listTables(found.id, user.id),
  ])

  return (
    <>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <h1>{found.name}</h1>
          {found.createdBy === user.id && (
            <NameForm
              rename
              action={renameSpace.bind(null, found.slug)}
              trigger="Rename space"
              title="Rename space"
              label="Space name"
              hint="Links keep working"
              maxLength={40}
              defaultValue={found.name}
            />
          )}
        </div>
        <div className={styles.wrap}>
          <Button href={`/s/${found.slug}/settings`} variant="ghost">
            Settings
          </Button>
          <NameForm
            action={createTable.bind(null, found.slug)}
            trigger="New table"
            title="New table"
            label="Table name"
            hint="For example, Sprint 42 planning"
            maxLength={60}
          />
        </div>
      </header>
      <section className={styles.section} aria-labelledby="tables">
        <h2 id="tables">Tables</h2>
        {tables.length ? (
          <ul className={styles.list}>
            {tables.map((t) => (
              <li key={t.id} className={styles.row}>
                <div className={clsx(styles.wrap, styles.grow)}>
                  <h3>{t.name}</h3>
                  {t.createdBy === user.id && (
                    <NameForm
                      rename
                      action={renameTable.bind(null, found.slug, t.id)}
                      trigger="Rename room"
                      title="Rename room"
                      label="Room name"
                      hint="Links keep working"
                      maxLength={60}
                      defaultValue={t.name}
                    />
                  )}
                </div>
                <Badge
                  tone={t.visibility === "public" ? "public" : "invite-only"}
                />
                {t.status === "open" && <Badge tone="live" />}
                <Button href={`/s/${found.slug}/t/${t.id}`} variant="secondary">
                  Join table
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No tables yet.</p>
        )}
      </section>
      <section className={styles.section} aria-labelledby="members">
        <h2 id="members">Members</h2>
        <ul className={styles.wrap}>
          {members.map((m) => (
            <li key={m.userId} className={styles.row}>
              <Avatar
                seed={m.avatarSeed ?? m.name}
                style={m.avatarStyle}
                size="sm"
              />
              {m.name}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
