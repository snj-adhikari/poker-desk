import type { ComponentProps, CSSProperties, ReactNode } from "react"
import { Seat } from "./Seat"
import styles from "./FeltTable.module.css"

export function FeltTable({
  seats,
  children,
}: {
  seats: (ComponentProps<typeof Seat> & { id: string })[]
  children: ReactNode
}) {
  return (
    <section
      aria-label="Table"
      className={styles.table}
      data-theme="felt"
      data-mode="dark"
    >
      <div className={styles.centre}>{children}</div>
      <ol
        className={styles.seats}
        data-many={seats.length > 8 || undefined}
        data-crowded={seats.length === 7 || seats.length === 8 || undefined}
        data-seven={seats.length === 7 || undefined}
      >
        {seats.map((seat, index) => (
          <li
            key={seat.id}
            style={
              {
                "--angle": `${-140 + (360 * index) / seats.length}deg`,
              } as CSSProperties
            }
          >
            <Seat {...seat} />
          </li>
        ))}
      </ol>
    </section>
  )
}
