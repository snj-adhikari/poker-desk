import type { Metadata } from "next"
import { Suspense } from "react"
import { listMySpaces } from "@/lib/spaces/queries"
import { getProfileUser } from "../user"
import { SpacesSection } from "../_sections/SpacesSection"
import MeLoading from "../loading"

export const metadata: Metadata = { title: "Spaces · Poker Arena" }

export default function MeSpacesPage() {
  return (
    <Suspense fallback={<MeLoading />}>
      <MeSpaces />
    </Suspense>
  )
}

async function MeSpaces() {
  const profile = await getProfileUser("/me/spaces")
  const spaces = await listMySpaces(profile.id)
  return <SpacesSection userId={profile.id} spaces={spaces} />
}
