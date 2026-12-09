import { redirect } from "next/navigation"
import { safeCallbackURL } from "@/lib/safe-callback"
import { HomeContent } from "./HomeContent"

export async function HomeRoute({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"]
}) {
  const { error, callbackURL } = await searchParams
  const code = Array.isArray(error) ? error[0] : error
  if (code) {
    const params = new URLSearchParams({ error: code })
    const target = safeCallbackURL(
      typeof callbackURL === "string" ? callbackURL : undefined,
    )
    if (target !== "/") params.set("callbackURL", target)
    redirect(`/sign-in?${params}`)
  }
  return <HomeContent />
}
