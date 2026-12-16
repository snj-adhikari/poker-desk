import type { Metadata } from "next"
import { Suspense } from "react"
import { getEstimateDistribution, getLedgerRows } from "@/lib/profile/queries"
import { cumulativeNet, monthlyResults } from "@/lib/profile/series"
import { getProfileUser } from "../user"
import { ChartsSection } from "../_sections/ChartsSection"
import MeLoading from "../loading"

export const metadata: Metadata = { title: "Charts · Poker Arena" }

export default function ChartsPage() {
  return (
    <Suspense fallback={<MeLoading />}>
      <Charts />
    </Suspense>
  )
}

async function Charts() {
  const profile = await getProfileUser("/me/charts")
  const [ledger, distribution] = await Promise.all([
    getLedgerRows(profile.id),
    getEstimateDistribution(profile.id),
  ])
  return (
    <ChartsSection
      net={cumulativeNet(ledger)}
      months={monthlyResults(ledger)}
      distribution={distribution}
    />
  )
}
