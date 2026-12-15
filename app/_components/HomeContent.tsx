import { configuredProviders } from "@/lib/auth"
import { getSession } from "@/lib/session"
import { listMySpaces } from "@/lib/spaces/queries"
import { HomeHero } from "./HomeHero"

export async function HomeContent() {
  const session = await getSession()
  const account = session && !session.user.isAnonymous ? session.user : null

  const spaces = account ? await listMySpaces(account.id) : []

  return (
    <HomeHero
      name={account?.name}
      providers={configuredProviders}
      spaces={spaces}
    />
  )
}
