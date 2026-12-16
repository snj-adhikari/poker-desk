import type { Metadata } from "next"
import { Suspense } from "react"
import { getChipProfile, getRoomBalances } from "@/lib/profile/queries"
import { getProfileUser } from "../user"
import { ChipsSection } from "../_sections/ChipsSection"
import MeLoading from "../loading"

export const metadata: Metadata = { title: "Chips · Poker Arena" }

export default function ChipsPage() {
  return (
    <Suspense fallback={<MeLoading />}>
      <Chips />
    </Suspense>
  )
}

async function Chips() {
  const profile = await getProfileUser("/me/chips")
  const [chips, rooms] = await Promise.all([
    getChipProfile(profile.id),
    getRoomBalances(profile.id),
  ])
  return (
    <ChipsSection
      userId={profile.id}
      netChips={chips.netChips}
      roundsPlayed={chips.roundsPlayed}
      rooms={rooms}
    />
  )
}
