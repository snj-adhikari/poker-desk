import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Chip } from "@/components/ui/Chip"
import { Input } from "@/components/ui/Input"
import { findSpace, members, space } from "@/lib/mock"
import styles from "../../../shell.module.css"

type Props = { params: Promise<{ slug: string }> }

export const metadata: Metadata = { title: "Space settings · Poker Arena" }

export const generateStaticParams = () => [{ slug: space.slug }]

export default async function SettingsPage({ params }: Props) {
  const found = findSpace((await params).slug)
  if (!found) notFound()

  return (
    <main className={styles.page}>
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
              <Avatar seed={m.avatarSeed} size="sm" />
              <span className={styles.grow}>{m.name}</span>
              <Badge tone={m.role === "admin" ? "success" : "neutral"}>
                {m.role === "admin" ? "Admin" : "Member"}
              </Badge>
            </li>
          ))}
        </ul>
        <Input
          label="Invite link"
          hint="Demo link, it does not work yet"
          readOnly
          defaultValue={`https://poker-arena.example/invite/${found.slug}-demo`}
        />
      </section>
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
    </main>
  )
}
