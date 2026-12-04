import clsx from "clsx"
import { cardFace } from "@/lib/cards"
import type { Unit } from "@/lib/types"
import styles from "./PlayingCard.module.css"
import utilStyles from "@/styles/utilities.module.css"

export type PlayingCardState =
  | "face-down"
  | "default"
  | "hover"
  | "selected"
  | "focus"
  | "voted"
  | "revealed"
  | "consensus"
  | "high"
  | "low"

interface PlayingCardProps {
  value?: string
  state?: PlayingCardState
  size?: "xs" | "sm" | "md" | "lg"
  index?: number
  unit?: Unit
  onClick?: () => void
  className?: string
}

const TAG: Partial<Record<PlayingCardState, string>> = {
  voted: "Voted",
  selected: "Selected",
  consensus: "Consensus",
  high: "High",
  low: "Low",
}

const stateClass: Record<PlayingCardState, string | undefined> = {
  "face-down": styles.down,
  default: undefined,
  hover: styles.hover,
  selected: styles.selected,
  focus: styles.focus,
  voted: styles.down,
  revealed: styles.revealed,
  consensus: clsx(styles.revealed, styles.consensus),
  high: clsx(styles.revealed, styles.high),
  low: clsx(styles.revealed, styles.low),
}

export function PlayingCard({
  value,
  state = "default",
  size = "md",
  index,
  unit = "hours",
  onClick,
  className,
}: PlayingCardProps) {
  const hidden = state === "face-down" || state === "voted"
  const face =
    value !== undefined && !hidden ? cardFace(value, unit) : undefined
  const tag = TAG[state]
  const Root = onClick ? "button" : "span"

  return (
    <Root
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-pressed={onClick ? state === "selected" : undefined}
      role={onClick ? undefined : "img"}
      aria-label={
        face
          ? `${face.ariaLabel}${tag ? `, ${tag}` : ""}`
          : (tag ?? "Face-down card")
      }
      className={clsx(
        styles.root,
        styles[size],
        stateClass[state],
        face?.special && styles.special,
        onClick && utilStyles.focusRing,
        className,
      )}
      style={
        index === undefined
          ? undefined
          : ({ "--i": index } as React.CSSProperties)
      }
    >
      <span className={styles.inner} aria-hidden="true">
        <span className={styles.face}>
          {face && (
            <>
              <span className={styles.corner}>
                {face.rank}
                <br />
                {face.suit}
              </span>
              <span className={styles.value}>{face.rank}</span>
              <span className={styles.amount}>{face.short}</span>
              <span className={clsx(styles.corner, styles.cornerBr)}>
                {face.rank}
                <br />
                {face.suit}
              </span>
            </>
          )}
        </span>
        <span className={styles.back} />
      </span>
      {tag && (
        <span
          className={clsx(styles.tag, styles[`tag${tag}`], utilStyles.pill)}
        >
          {tag}
        </span>
      )}
    </Root>
  )
}
