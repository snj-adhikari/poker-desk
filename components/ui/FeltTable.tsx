import type { ComponentProps, CSSProperties, ReactNode, Ref } from "react"
import { ChipStack } from "./ChipStack"
import { Seat } from "./Seat"
import styles from "./FeltTable.module.css"

export function FeltTable({
  seats,
  pot,
  tableRef,
  children,
}: {
  seats: (ComponentProps<typeof Seat> & { id: string })[]
  pot?: number
  tableRef?: Ref<HTMLElement>
  children: ReactNode
}) {
  return (
    <section
      ref={tableRef}
      aria-label="Table"
      className={styles.table}
      data-theme="felt"
      data-mode="dark"
    >
      <div className={styles.centre}>
        {pot !== undefined && (
          <div className={styles.pot} data-chip-pot>
            {pot > 0 && <ChipStack balance={pot} />}
          </div>
        )}
        {children}
      </div>
      <ol
        className={styles.seats}
        data-many={seats.length > 8 || undefined}
        data-crowded={seats.length === 7 || seats.length === 8 || undefined}
        data-seven={seats.length === 7 || undefined}
      >
        {seats.map((seat, index) => (
          <li
            key={seat.id}
            data-seat={seat.id}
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
