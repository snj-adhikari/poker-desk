import { configuredProviders } from "@/lib/auth"
import { getSession } from "@/lib/session"
import { HomeHero } from "./HomeHero"

export async function HomeContent() {
  const session = await getSession()
  const account = session && !session.user.isAnonymous ? session.user : null

  return <HomeHero name={account?.name} providers={configuredProviders} />
}
