import clsx from "clsx"
import styles from "./Stat.module.css"

type Tone = "neutral" | "success" | "danger"

interface StatProps {
  label: string
  value: string | number
  hint?: string
  tone?: Tone
  className?: string
}

export function Stat({
  label,
  value,
  hint,
  tone = "neutral",
  className,
}: StatProps) {
  return (
    <div className={clsx(styles.stat, className)}>
      <dt className={styles.label}>{label}</dt>
      <dd className={clsx(styles.value, styles[tone])}>{value}</dd>
      {hint && <dd className={styles.hint}>{hint}</dd>}
    </div>
  )
}
