import clsx from "clsx"
import styles from "./Timer.module.css"
import utilStyles from "@/styles/utilities.module.css"

interface TimerProps {
  seconds?: number
  lowAt?: number
  label?: string
  className?: string
}

export function Timer({
  seconds = 0,
  lowAt = 30,
  label = "Time left",
  className,
}: TimerProps) {
  const low = seconds <= lowAt
  const mm = Math.floor(seconds / 60)
  const ss = String(seconds % 60).padStart(2, "0")
  return (
    <span
      role="timer"
      aria-label={`${label} ${mm} minutes ${ss} seconds${low ? ", low" : ""}`}
      className={clsx(
        styles.root,
        low && styles.low,
        utilStyles.pill,
        className,
      )}
    >
      <span key={seconds} className={styles.digits}>
        {mm}:{ss}
      </span>
      {low && <span>Low</span>}
    </span>
  )
}
