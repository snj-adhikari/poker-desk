import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Stat } from "@/components/ui/Stat"
import { winRate } from "@/lib/profile/series"
import styles from "../me.module.css"

interface StatsSectionProps {
  roundsPlayed: number
  roundsWon: number
  exactMatches: number
  bonusesEarned: number
  bonusChips: number
  averageDeviation: number | null
  finalisedVotes: number
}

export function StatsSection(props: StatsSectionProps) {
  const {
    roundsPlayed,
    roundsWon,
    exactMatches,
    bonusesEarned,
    bonusChips,
    averageDeviation,
    finalisedVotes,
  } = props

  if (roundsPlayed === 0 && finalisedVotes === 0)
    return (
      <Card title="Rounds and stats" headingId="stats-heading">
        <div className={styles.empty}>
          <p>
            No rounds yet. Your stats appear after your first revealed round.
          </p>
          <Button href="/create-table">Start a table</Button>
        </div>
      </Card>
    )

  return (
    <Card
      title="Rounds and stats"
      headingId="stats-heading"
      description="Counted from revealed rounds you took part in."
    >
      <dl className={styles.stats}>
        <Stat label="Rounds played" value={roundsPlayed} />
        <Stat label="Rounds won" value={roundsWon} />
        <Stat label="Win rate" value={`${winRate(roundsPlayed, roundsWon)}%`} />
        <Stat
          label="Exact matches"
          value={exactMatches}
          hint={`Of ${finalisedVotes} finalised`}
        />
        <Stat
          label="Bonuses earned"
          value={bonusesEarned}
          hint={`${bonusChips} bonus chips`}
        />
        <Stat
          label="Average deviation"
          value={averageDeviation ?? "n/a"}
          hint="From the final estimate"
        />
      </dl>
    </Card>
  )
}
