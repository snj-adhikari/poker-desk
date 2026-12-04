import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { MockButton } from "@/app/_components/MockButton"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { findSpace, members, space, tables } from "@/lib/mock"
import styles from "../../shell.module.css"

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = () => [{ slug: space.slug }]

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = findSpace((await params).slug)
  return { title: `${found?.name ?? "Space"} · Poker Arena` }
}

export default async function LobbyPage({ params }: Props) {
  const found = findSpace((await params).slug)
  if (!found) notFound()

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>{found.name}</h1>
        <div className={styles.wrap}>
          <Button href={`/s/${found.slug}/settings`} variant="ghost">
            Settings
          </Button>
          <MockButton message="New tables arrive with the database (demo only)">
            New table
          </MockButton>
        </div>
      </header>
      <section className={styles.section} aria-labelledby="tables">
        <h2 id="tables">Tables</h2>
        <ul className={styles.list}>
          {tables.map((t) => (
            <li key={t.id} className={styles.row}>
              <h3 className={styles.grow}>{t.name}</h3>
              <Badge tone="invite-only" />
              <Badge tone="live" />
              <Button href={`/s/${found.slug}/t/${t.id}`} variant="secondary">
                Join table
              </Button>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.section} aria-labelledby="members">
        <h2 id="members">Members</h2>
        <ul className={styles.wrap}>
          {members.map((m) => (
            <li key={m.userId} className={styles.row}>
              <Avatar seed={m.avatarSeed} size="sm" />
              {m.name}
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
