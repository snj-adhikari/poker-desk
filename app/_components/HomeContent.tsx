import { redirect } from "next/navigation"
import { configuredProviders } from "@/lib/auth"
import { getSession } from "@/lib/session"
import { HomeHero } from "./HomeHero"

export async function HomeContent({ error }: { error?: string } = {}) {
  if (error) redirect(`/sign-in?${new URLSearchParams({ error })}`)

  const session = await getSession()
  const account = session && !session.user.isAnonymous ? session.user : null

  return <HomeHero name={account?.name} providers={configuredProviders} />
}
