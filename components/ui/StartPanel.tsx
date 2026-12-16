import { Avatar } from "./Avatar"
import { Badge } from "./Badge"
import { Button } from "./Button"
import styles from "./StartPanel.module.css"

export interface StartPanelPerson {
  id: string
  name: string
  seed?: string
  avatarStyle?: string | null
  dealer?: boolean
}

interface StartPanelProps {
  ticketCount: number
  firstTicket?: { key?: string; title: string }
  people: StartPanelPerson[]
  isDealer: boolean
  starting?: boolean
  disabled?: boolean
  onStart?: () => void
}

const MAX_SHOWN = 8

export function ticketCountText(count: number, isDealer: boolean) {
  if (count === 0)
    return isDealer ? "Start an open estimation round" : "Open estimation round"
  const noun = count === 1 ? "ticket" : "tickets"
  return isDealer
    ? `Start the round with ${count} ${noun}`
    : `${count} ${noun} queued`
}

export function StartPanel({
  ticketCount,
  firstTicket,
  people,
  isDealer,
  starting = false,
  disabled = false,
  onStart,
}: StartPanelProps) {
  const shown = people.slice(0, MAX_SHOWN)
  const extra = people.length - shown.length
  const countText = ticketCountText(ticketCount, isDealer)

  return (
    <section
      className={styles.panel}
      aria-labelledby="start-panel-heading"
      aria-busy={starting}
    >
      <h2 id="start-panel-heading" className={styles.heading}>
        {countText}
      </h2>
      {firstTicket && (
        <p className={styles.first}>
          <span className={styles.eyebrow}>First up</span>{" "}
          {firstTicket.key && <strong>{firstTicket.key}</strong>}{" "}
          {firstTicket.title}
        </p>
      )}
      <div className={styles.table}>
        <p className={styles.eyebrow}>
          {people.length === 1
            ? "1 at the table"
            : `${people.length} at the table`}
        </p>
        <ul className={styles.people} aria-label="At the table">
          {shown.map((person) => (
            <li key={person.id}>
              <Avatar
                seed={person.seed}
                style={person.avatarStyle}
                name={person.name}
                size="xs"
              />
              {person.dealer && (
                <>
                  <span className={styles.name}>{person.name}</span>
                  <Badge tone="success">Dealer</Badge>
                </>
              )}
            </li>
          ))}
          {extra > 0 && <li className={styles.more}>+{extra} more</li>}
        </ul>
      </div>
      <div role="status" aria-live="polite" className={styles.status}>
        {starting && (
          <>
            <span className={styles.spinner} aria-hidden="true" />
            Starting the round…
          </>
        )}
      </div>
      {isDealer ? (
        <Button
          size="lg"
          className={styles.start}
          autoFocus
          disabled={disabled}
          aria-disabled={disabled || starting}
          onClick={starting ? undefined : onStart}
        >
          {ticketCount > 0 ? "Start ticket" : "Start round"}
        </Button>
      ) : (
        <p className={styles.waiting}>
          The dealer will start the round shortly
        </p>
      )}
    </section>
  )
}
