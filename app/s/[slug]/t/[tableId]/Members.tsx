import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import type { Present } from "@/lib/realtime/channel"
import styles from "./members.module.css"

interface Props {
  present: Present[]
  dealerId: string
  currentUserId: string
}

export function Members({ present, dealerId, currentUserId }: Props) {
  if (!present.length) return null
  return (
    <section className={styles.members} aria-labelledby="members-heading">
      <h2 id="members-heading">At the table</h2>
      <ul className={styles.list}>
        {present.map((p) => (
          <li key={p.userId} className={p.away ? styles.away : undefined}>
            <Avatar seed={p.seed} name={p.name} size="sm" />
            <span>
              {p.name}
              {p.userId === currentUserId && " (you)"}
            </span>
            {p.userId === dealerId && <Badge tone="success">Dealer</Badge>}
            {p.away && <Badge>Away</Badge>}
          </li>
        ))}
      </ul>
    </section>
  )
}
