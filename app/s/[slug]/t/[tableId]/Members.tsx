import { Avatar } from "@/components/ui/Avatar"
import { Badge } from "@/components/ui/Badge"
import type { SuitPalette } from "@/lib/player-suit"
import type { Present } from "@/lib/realtime/channel"
import type { Member } from "@/lib/types"
import styles from "./members.module.css"

interface Props {
  present: Present[]
  members: Member[]
  dealerId: string
  currentUserId: string
  suits?: Map<string, SuitPalette>
}

export function Members({
  present,
  members,
  dealerId,
  currentUserId,
  suits,
}: Props) {
  if (!present.length) return null
  return (
    <section className={styles.members} aria-labelledby="members-heading">
      <h2 id="members-heading">At the table</h2>
      <ul className={styles.list}>
        {present.map((p) => {
          const suit = suits?.get(p.userId)
          return (
            <li key={p.userId} className={p.away ? styles.away : undefined}>
              <Avatar
                seed={
                  members.find((m) => m.userId === p.userId)?.avatarSeed ??
                  p.seed
                }
                style={members.find((m) => m.userId === p.userId)?.avatarStyle}
                name={p.name}
                size="sm"
              />
              <span>
                {suit && (
                  <span
                    className={styles.suitMark}
                    style={{ color: suit.accent }}
                    aria-hidden="true"
                  >
                    {suit.symbol}
                  </span>
                )}
                {p.name}
                {p.userId === currentUserId && " (you)"}
              </span>
              {p.userId === dealerId && <Badge tone="success">Dealer</Badge>}
              {p.away && <Badge>Away</Badge>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
