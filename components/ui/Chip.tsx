import clsx from "clsx"
import styles from "./Chip.module.css"
import utilStyles from "@/styles/utilities.module.css"

interface ChipProps {
  selected?: boolean
  onClick?: () => void
  onRemove?: () => void
  className?: string
  children?: React.ReactNode
}

export function Chip({
  selected,
  onClick,
  onRemove,
  className,
  children,
}: ChipProps) {
  const cls = clsx(
    styles.root,
    utilStyles.pill,
    selected && styles.selected,
    onClick && styles.toggle,
    className,
  )
  return (
    <span className={cls}>
      {onClick ? (
        <button
          type="button"
          aria-pressed={!!selected}
          onClick={onClick}
          className={clsx(styles.button, utilStyles.focusRing)}
        >
          {children}
        </button>
      ) : (
        children
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${typeof children === "string" ? children : ""}`.trim()}
          className={clsx(styles.button, utilStyles.focusRing)}
        >
          ✕
        </button>
      )}
    </span>
  )
}
