"use client"

import type { RoleStats, Summary } from "@/lib/table"
import type { BonusResult } from "@/lib/chips-results"
import styles from "./ResultsPopup.module.css"

interface Props {
  summary: Summary
  roleStats: RoleStats[]
  argues: Record<string, string>
  bonuses: BonusResult[]
  nameOf: (userId: string) => string
  finalised: boolean
}

export function ResultsPopup({
  summary,
  roleStats,
  argues,
  bonuses,
  nameOf,
  finalised,
}: Props) {
  const hasArgues = Object.keys(argues).length > 0
  return (
    <div
      className={styles.root}
      role="complementary"
      aria-label="Round results"
    >
      <dl className={styles.stats}>
        <div>
          <dt>Mean</dt>
          <dd>{summary.mean ?? "—"}</dd>
        </div>
        <div>
          <dt>Median</dt>
          <dd>{summary.median ?? "—"}</dd>
        </div>
        <div>
          <dt>Spread</dt>
          <dd>{summary.spread ?? "—"}</dd>
        </div>
        <div>
          <dt>Agreement</dt>
          <dd className={summary.consensus ? styles.agreed : styles.conflict}>
            {summary.consensus ? "Agreed" : "Conflict"}
          </dd>
        </div>
      </dl>

      {roleStats.map((rs) => (
        <dl key={rs.role} className={styles.stats}>
          <div>
            <dt>{rs.role.toUpperCase()} max</dt>
            <dd>{rs.max}</dd>
          </div>
          <div>
            <dt>{rs.role.toUpperCase()} min</dt>
            <dd>{rs.min}</dd>
          </div>
        </dl>
      ))}

      {summary.high.length > 0 && (
        <p className={styles.outliers}>
          <strong>High:</strong> {summary.high.map(nameOf).join(", ")}
        </p>
      )}
      {summary.low.length > 0 && (
        <p className={styles.outliers}>
          <strong>Low:</strong> {summary.low.map(nameOf).join(", ")}
        </p>
      )}

      {hasArgues && (
        <section className={styles.section}>
          <h3 className={styles.heading}>Argued points</h3>
          <ul className={styles.list}>
            {Object.entries(argues).map(([userId, value]) => (
              <li key={userId}>
                {nameOf(userId)} → {value}
              </li>
            ))}
          </ul>
        </section>
      )}

      {finalised && bonuses.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.heading}>Chip bonuses</h3>
          <ul className={styles.list}>
            {bonuses.map((b) => (
              <li key={b.userId}>
                {nameOf(b.userId)} +{b.bonus} — {b.reason.join(", ")}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
