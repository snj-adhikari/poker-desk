import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Chip } from "@/components/ui/Chip"
import { requireUser } from "@/lib/session"
import { listActiveInvites } from "@/lib/invites/queries"
import { getSpaceBySlug, listMembers } from "@/lib/spaces/queries"
import { CreateInvite, RevokeInvite } from "./InviteActions"
import { MemberActions } from "./MemberActions"
import styles from "../../../shell.module.css"

type Props = { params: Promise<{ slug: string }> }

export const metadata: Metadata = { title: "Space settings · Poker Arena" }

export default function SettingsPage({ params }: Props) {
  return (
    <main className={styles.page}>
      <Suspense fallback={<p className={styles.muted}>Loading settings…</p>}>
        <Settings params={params} />
      </Suspense>
    </main>
  )
}

async function Settings({ params }: Props) {
  const { slug } = await params
  const user = await requireUser(`/s/${slug}/settings`)
  const found = await getSpaceBySlug(slug, user.id)
  if (!found) notFound()
  const isAdmin = found.role === "admin"
  const [members, invites] = await Promise.all([
    listMembers(found.id),
    isAdmin ? listActiveInvites(found.id) : [],
  ])

  return (
    <>
      <header className={styles.header}>
        <h1>{found.name} settings</h1>
        <Button href={`/s/${found.slug}`} variant="ghost">
          Back to lobby
        </Button>
      </header>
      <section className={styles.section} aria-labelledby="members">
        <h2 id="members">Members and roles</h2>
        <ul className={styles.list}>
          {members.map((m) => (
            <li key={m.userId} className={styles.row}>
              <Avatar
                seed={m.avatarSeed ?? m.name}
                style={m.avatarStyle}
                size="sm"
              />
              <span className={styles.grow}>
                {m.name}
                {m.userId === user.id && " (you)"}
              </span>
              <Badge tone={m.role === "admin" ? "success" : "neutral"}>
                {m.role === "admin" ? "Admin" : "Member"}
              </Badge>
              {isAdmin && (
                <MemberActions
                  spaceSlug={found.slug}
                  userId={m.userId}
                  role={m.role}
                />
              )}
            </li>
          ))}
        </ul>
      </section>
      {isAdmin && (
        <section className={styles.section} aria-labelledby="invites">
          <h2 id="invites">Invites</h2>
          <CreateInvite spaceSlug={found.slug} />
          {invites.length > 0 && (
            <ul className={styles.list}>
              {invites.map((i) => (
                <li key={i.id} className={styles.row}>
                  <span className={styles.grow}>
                    {i.email}
                    <span className={styles.muted}>
                      {" "}
                      · expires{" "}
                      {i.expiresAt.toLocaleDateString("en-AU", {
                        dateStyle: "medium",
                      })}
                    </span>
                  </span>
                  <Badge tone={i.role === "admin" ? "success" : "neutral"}>
                    {i.role === "admin" ? "Admin" : "Member"}
                  </Badge>
                  <RevokeInvite spaceSlug={found.slug} inviteId={i.id} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <section className={styles.section} aria-labelledby="deck">
        <h2 id="deck">Deck and unit</h2>
        <p>
          Unit: <strong>{found.unit}</strong>
        </p>
        <div className={styles.wrap}>
          {found.deck.map((v) => (
            <Chip key={v}>{v}</Chip>
          ))}
        </div>
      </section>
      <section className={styles.section} aria-labelledby="jira">
        <h2 id="jira">Jira</h2>
        <div className={styles.wrap}>
          <Button variant="secondary" disabled>
            Connect Jira
          </Button>
          <Badge>Coming soon</Badge>
        </div>
      </section>
    </>
  )
}
