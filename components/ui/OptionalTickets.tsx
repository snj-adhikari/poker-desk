import styles from "./OptionalTickets.module.css"

export function OptionalTickets({
  children,
  jira,
}: {
  children: React.ReactNode
  jira: React.ReactNode
}) {
  return (
    <section className={styles.root} aria-labelledby="optional-tickets-heading">
      <h2 id="optional-tickets-heading">Tickets (optional)</h2>
      <p>Estimate without a ticket, or add one for your group.</p>
      {jira}
      <details className={styles.manual}>
        <summary>Add a ticket manually</summary>
        <div className={styles.content}>{children}</div>
      </details>
    </section>
  )
}
