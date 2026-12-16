import type { Metadata } from "next"
import { Suspense } from "react"
import { eq } from "drizzle-orm"
import { configuredProviders } from "@/lib/auth"
import { db } from "@/lib/db/client"
import { account } from "@/lib/db/schema"
import { getProfileUser } from "../user"
import { AccountSection } from "../_sections/AccountSection"
import MeLoading from "../loading"

export const metadata: Metadata = { title: "Account · Poker Arena" }

export default function AccountPage({
  searchParams,
}: PageProps<"/me/account">) {
  return (
    <Suspense fallback={<MeLoading />}>
      <Account searchParams={searchParams} />
    </Suspense>
  )
}

async function Account({
  searchParams,
}: {
  searchParams: PageProps<"/me/account">["searchParams"]
}) {
  const profile = await getProfileUser("/me/account")
  const { linked } = await searchParams
  const rows = await db
    .select({ providerId: account.providerId })
    .from(account)
    .where(eq(account.userId, profile.id))
  return (
    <AccountSection
      profile={{
        name: profile.name,
        seed: profile.seed ?? profile.id,
        style: profile.style,
      }}
      providers={[...new Set(rows.map((r) => r.providerId))]}
      atlassianAvailable={configuredProviders.includes("atlassian")}
      justLinked={linked === "atlassian"}
    />
  )
}
