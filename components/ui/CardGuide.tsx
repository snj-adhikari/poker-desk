import clsx from "clsx"
import { cardFace } from "@/lib/cards"
import type { Unit } from "@/lib/types"
import { PlayingCard } from "./PlayingCard"
import styles from "./CardGuide.module.css"

interface CardGuideProps {
  values: string[]
  unit?: Unit
  className?: string
}

export function CardGuide({
  values,
  unit = "hours",
  className,
}: CardGuideProps) {
  return (
    <ul className={clsx(styles.root, className)} aria-label="Card guide">
      {values.map((v) => {
        const face = cardFace(v, unit)
        return (
          <li key={v} className={styles.item}>
            <PlayingCard value={v} unit={unit} size="sm" />
            <span>
              <strong>{face.name}</strong>
              <br />
              <span className={styles.short}>{face.short}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
