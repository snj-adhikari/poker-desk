import type { Metadata } from "next"
import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { members, space, tables } from "@/lib/mock"
import { CreateSpace } from "./CreateSpace"
import styles from "../shell.module.css"

export const metadata: Metadata = { title: "Spaces · Poker Arena" }

export default function SpacesPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>My spaces</h1>
        <CreateSpace />
      </header>
      <ul className={styles.list}>
        <li className={styles.row}>
          <div className={styles.grow}>
            <h2>{space.name}</h2>
            <p className={styles.muted}>
              {members.length} members · {tables.length} table
            </p>
          </div>
          <div className={styles.faces}>
            {members.map((m) => (
              <Avatar key={m.userId} seed={m.avatarSeed} size="sm" />
            ))}
          </div>
          <Badge tone="success">Admin</Badge>
          <Button href={`/s/${space.slug}`} variant="secondary">
            Open
          </Button>
        </li>
      </ul>
    </main>
  )
}
