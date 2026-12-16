import type { Metadata } from "next"
import { Suspense } from "react"
import {
  getBonusTotals,
  getChipProfile,
  getEstimateStats,
} from "@/lib/profile/queries"
import { getProfileUser } from "../user"
import { StatsSection } from "../_sections/StatsSection"
import MeLoading from "../loading"

export const metadata: Metadata = { title: "Rounds and stats · Poker Arena" }

export default function StatsPage() {
  return (
    <Suspense fallback={<MeLoading />}>
      <Stats />
    </Suspense>
  )
}

async function Stats() {
  const profile = await getProfileUser("/me/stats")
  const [chips, bonuses, estimates] = await Promise.all([
    getChipProfile(profile.id),
    getBonusTotals(profile.id),
    getEstimateStats(profile.id),
  ])
  return (
    <StatsSection
      roundsPlayed={chips.roundsPlayed}
      roundsWon={chips.roundsWon}
      exactMatches={estimates.exactMatches}
      bonusesEarned={bonuses.earned}
      bonusChips={bonuses.total}
      averageDeviation={estimates.averageDeviation}
      finalisedVotes={estimates.finalisedVotes}
    />
  )
}
