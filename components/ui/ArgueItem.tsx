import clsx from "clsx"
import { Avatar } from "./Avatar"
import { Badge } from "./Badge"
import styles from "./ArgueItem.module.css"

interface ArgueItemProps {
  name: string
  seed?: string
  avatarStyle?: string | null
  value: string
  outlier?: "high" | "low"
  reason: string
  index?: number
  className?: string
}

export function ArgueItem({
  name,
  seed,
  avatarStyle,
  value,
  outlier,
  reason,
  index = 0,
  className,
}: ArgueItemProps) {
  return (
    <li
      className={clsx(styles.root, outlier && styles[outlier], className)}
      style={{ "--i": index } as React.CSSProperties}
    >
      <Avatar seed={seed ?? name} style={avatarStyle} size="sm" />
      <div className={styles.body}>
        <div className={styles.head}>
          <strong>{name}</strong>
          <span className={styles.value}>{value}</span>
          {outlier && <Badge tone={outlier} />}
        </div>
        <p>{reason}</p>
      </div>
    </li>
  )
}
