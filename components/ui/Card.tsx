import type { ReactNode } from "react"
import clsx from "clsx"
import styles from "./Card.module.css"
import utilStyles from "@/styles/utilities.module.css"

interface CardProps {
  title?: string
  description?: string
  action?: ReactNode
  headingId?: string
  className?: string
  children?: ReactNode
}

export function Card({
  title,
  description,
  action,
  headingId,
  className,
  children,
}: CardProps) {
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={clsx(styles.card, utilStyles.cardShadow, className)}
    >
      {(title || action) && (
        <header className={styles.header}>
          <div>
            {title && <h2 id={headingId}>{title}</h2>}
            {description && <p className={styles.description}>{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
