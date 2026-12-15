import { getSession } from "@/lib/session"
import { listMySpaces } from "@/lib/spaces/queries"
import { MySpacesLink } from "./MySpacesLink"

export async function NavSpaces() {
  const session = await getSession()
  if (!session || session.user.isAnonymous) return null
  const spaces = await listMySpaces(session.user.id)

  return (
    <MySpacesLink
      href={spaces.length === 1 ? `/s/${spaces[0].slug}` : "/spaces"}
      label={spaces.length === 1 ? "My space" : "My spaces"}
    />
  )
}
