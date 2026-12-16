import Link from "next/link"
import type { Route } from "next"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { ChipStack } from "@/components/ui/ChipStack"
import { Stat } from "@/components/ui/Stat"
import { CountUp } from "../CountUp"
import styles from "../me.module.css"

export interface RoomBalance {
  tableId: string
  tableName: string
  spaceSlug: string
  spaceName: string
  balance: number
}

interface ChipsSectionProps {
  userId: string
  netChips: number
  roundsPlayed: number
  rooms: RoomBalance[]
}

export function ChipsSection({
  userId,
  netChips,
  roundsPlayed,
  rooms,
}: ChipsSectionProps) {
  const total = rooms.reduce((sum, r) => sum + r.balance, 0)
  const empty = rooms.length === 0 && roundsPlayed === 0

  if (empty)
    return (
      <Card title="Chips" headingId="chips-heading">
        <div className={styles.empty}>
          <p>
            No chips yet. Join a table and play a round to start your stack.
          </p>
          <Button href="/create-table">Start a table</Button>
        </div>
      </Card>
    )

  return (
    <>
      <Card
        title="Chips"
        headingId="chips-heading"
        description="Your stack across every room."
      >
        <div className={styles.hero}>
          <span className={styles.arrive}>
            <ChipStack balance={total} owner={userId} />
          </span>
          <div className={styles.balance}>
            <span className={styles.muted}>Balance across rooms</span>
            <span className={styles.balanceValue}>
              <CountUp value={total} />
            </span>
          </div>
        </div>
        <dl className={styles.stats}>
          <Stat
            label="Lifetime net"
            value={netChips > 0 ? `+${netChips}` : netChips}
            tone={
              netChips > 0 ? "success" : netChips < 0 ? "danger" : "neutral"
            }
          />
          <Stat label="Rounds played" value={roundsPlayed} />
          <Stat label="Rooms" value={rooms.length} />
        </dl>
      </Card>
      <Card title="Balance by room" headingId="rooms-heading">
        {rooms.length ? (
          <ul className={styles.rooms}>
            {rooms.map((room) => (
              <li key={room.tableId} className={styles.room}>
                <span className={styles.roomName}>
                  <Link
                    href={`/s/${room.spaceSlug}/t/${room.tableId}` as Route}
                  >
                    {room.tableName}
                  </Link>
                  <span className={styles.muted}>{room.spaceName}</span>
                </span>
                <Badge tone="neutral">{room.balance} chips</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>No room balances yet.</p>
        )}
      </Card>
    </>
  )
}
