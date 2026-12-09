import type { Metadata } from "next"
import { Suspense } from "react"
import { eq } from "drizzle-orm"
import { notFound } from "next/navigation"
import { db } from "@/lib/db/client"
import { user } from "@/lib/db/schema"
import { requireUser } from "@/lib/session"
import { configuredProviders } from "@/lib/auth"
import { AvatarPicker } from "./AvatarPicker"
import { ConnectAtlassian } from "./ConnectAtlassian"
import styles from "../shell.module.css"

export const metadata: Metadata = { title: "Me · Poker Arena" }

export default function MePage({ searchParams }: PageProps<"/me">) {
  return (
    <main className={styles.page}>
      <h1>Me</h1>
      <Suspense fallback={<p>Loading profile…</p>}>
        <Profile searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function Profile({
  searchParams,
}: {
  searchParams: PageProps<"/me">["searchParams"]
}) {
  const sessionUser = await requireUser("/me")
  const { linked } = await searchParams
  const [profile] = await db
    .select({
      name: user.name,
      seed: user.avatarSeed,
      style: user.avatarStyle,
    })
    .from(user)
    .where(eq(user.id, sessionUser.id))
    .limit(1)
  if (!profile) notFound()
  return (
    <>
      <AvatarPicker
        name={profile.name}
        seed={profile.seed ?? sessionUser.id}
        style={profile.style}
      />
      {linked === "atlassian" && (
        <p role="status">Atlassian account connected.</p>
      )}
      {configuredProviders.includes("atlassian") && <ConnectAtlassian />}
    </>
  )
}
