import type { Route } from "next"
import { redirect } from "next/navigation"

export default async function MePage({ searchParams }: PageProps<"/me">) {
  const { linked } = await searchParams
  redirect(
    (typeof linked === "string"
      ? `/me/account?linked=${encodeURIComponent(linked)}`
      : "/me/account") as Route,
  )
}
