import clsx from "clsx"
import { Badge } from "./Badge"
import styles from "./TicketPanel.module.css"
import utilStyles from "@/styles/utilities.module.css"

interface TicketPanelProps {
  ticketKey?: string
  href?: string
  title: string
  description?: string
  status?: string
  statusTone?: React.ComponentProps<typeof Badge>["tone"]
  className?: string
  children?: React.ReactNode
}

function safeHttps(href?: string): string | undefined {
  try {
    return href && new URL(href).protocol === "https:" ? href : undefined
  } catch {
    return undefined
  }
}

const external = { target: "_blank", rel: "noopener noreferrer" } as const

export function TicketPanel({
  ticketKey,
  href: hrefProp,
  title,
  description,
  status,
  statusTone = "live",
  className,
  children,
}: TicketPanelProps) {
  const href = safeHttps(hrefProp)
  return (
    <section
      className={clsx(styles.root, utilStyles.cardShadow, className)}
      aria-label={`Ticket ${ticketKey ?? title}`}
    >
      <div className={styles.meta}>
        {ticketKey &&
          (href ? (
            <a
              href={href}
              {...external}
              className={clsx(styles.key, utilStyles.focusRing)}
            >
              {ticketKey}
            </a>
          ) : (
            <span className={styles.key}>{ticketKey}</span>
          ))}
        {status && <Badge tone={statusTone}>{status}</Badge>}
      </div>
      <h2 className={styles.title}>
        {href ? (
          <a
            href={href}
            {...external}
            className={clsx(styles.titleLink, utilStyles.focusRing)}
          >
            {title}
          </a>
        ) : (
          title
        )}
      </h2>
      {description && (
        <details className={styles.details}>
          <summary className={utilStyles.focusRing}>Ticket details</summary>
          <p className={styles.description}>{description}</p>
        </details>
      )}
      {children}
    </section>
  )
}
