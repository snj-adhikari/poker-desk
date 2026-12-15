import clsx from "clsx"
import { Avatar } from "./Avatar"
import { ChipStack } from "./ChipStack"
import { PlayingCard } from "./PlayingCard"
import type { SuitPalette } from "@/lib/player-suit"
import styles from "./Seat.module.css"
import utilStyles from "@/styles/utilities.module.css"

type SeatState = "idle" | "thinking" | "voted" | "away" | "revealed"
type SeatResult = "high" | "low" | "consensus"

interface SeatProps {
  name: string
  seed?: string
  avatarStyle?: string | null
  state?: SeatState
  value?: string
  result?: SeatResult
  host?: boolean
  you?: boolean
  tableRole?: "dev" | "qa" | null
  index?: number
  suit?: SuitPalette
  className?: string
  chips?: number
  chipDelta?: number
  chipOwner?: string
}

const STATUS: Record<SeatState, string> = {
  idle: "Waiting",
  thinking: "Thinking",
  voted: "Voted",
  away: "Away",
  revealed: "Revealed",
}

const RESULT: Record<SeatResult, string> = {
  high: "High",
  low: "Low",
  consensus: "Consensus",
}

export function Seat({
  name,
  seed,
  avatarStyle,
  state = "idle",
  value,
  result,
  host,
  you,
  tableRole,
  index,
  suit,
  className,
  chips,
  chipDelta,
  chipOwner,
}: SeatProps) {
  const revealed = state === "revealed" && value !== undefined
  return (
    <div
      className={clsx(styles.root, styles[state], className)}
      style={
        index === undefined
          ? undefined
          : ({ "--i": index } as React.CSSProperties)
      }
    >
      <div className={styles.card}>
        {revealed ? (
          <PlayingCard
            value={value}
            state={result ?? "revealed"}
            size="sm"
            index={index}
            suit={suit}
          />
        ) : state === "voted" ? (
          <PlayingCard state="face-down" size="sm" suit={suit} />
        ) : (
          <span className={styles.slot} />
        )}
      </div>
      <span className={styles.avatarRow}>
        <span className={styles.avatar}>
          <Avatar seed={seed ?? name} style={avatarStyle} size="md" />
          {host && (
            <span className={styles.host} title="Dealer">
              <span aria-hidden="true">D</span>
              <span className={utilStyles.visuallyHidden}>Dealer</span>
            </span>
          )}
        </span>
        {chips !== undefined && (
          <ChipStack
            balance={chips}
            compact
            delta={chipDelta}
            owner={chipOwner ?? seed ?? name}
            className={styles.chips}
          />
        )}
      </span>
      <span className={styles.name}>
        {suit && (
          <span
            className={styles.suitMark}
            style={{ color: suit.accent }}
            aria-hidden="true"
          >
            {suit.symbol}
          </span>
        )}
        {name}
        {you && (
          <span className={clsx(styles.youTag, utilStyles.pill)}>You</span>
        )}
        {tableRole && (
          <span className={clsx(styles.roleTag, utilStyles.pill)}>
            {tableRole.toUpperCase()}
          </span>
        )}
      </span>
      <span className={styles.status}>
        {revealed && result ? RESULT[result] : STATUS[state]}
        {state === "thinking" && (
          <span className={styles.dots} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </span>
    </div>
  )
}
