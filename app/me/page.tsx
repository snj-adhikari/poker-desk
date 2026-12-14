import type { Metadata } from "next"
import { Suspense } from "react"
import { and, eq } from "drizzle-orm"
import { notFound } from "next/navigation"
import { db } from "@/lib/db/client"
import { account, user, userChipProfile } from "@/lib/db/schema"
import { requireUser } from "@/lib/session"
import { configuredProviders } from "@/lib/auth"
import { AvatarPicker } from "./AvatarPicker"
import { ConnectAtlassian } from "./ConnectAtlassian"
import { DisplayNameForm } from "./DisplayNameForm"
import styles from "../shell.module.css"

export const metadata: Metadata = { title: "Me · Poker Arena" }

function ChipsCard({
  profile,
}: {
  profile?: { netChips: number; roundsPlayed: number; roundsWon: number }
}) {
  const net = Math.max(0, profile?.netChips ?? 0)
  const played = profile?.roundsPlayed ?? 0
  const won = profile?.roundsWon ?? 0
  const winRate = played > 0 ? Math.round((won / played) * 100) : 0
  return (
    <section>
      <h2>Chips</h2>
      <dl>
        <div>
          <dt>Lifetime net</dt>
          <dd>{net}</dd>
        </div>
        <div>
          <dt>Rounds played</dt>
          <dd>{played}</dd>
        </div>
        <div>
          <dt>Rounds won</dt>
          <dd>{won}</dd>
        </div>
        <div>
          <dt>Win rate</dt>
          <dd>{winRate}%</dd>
        </div>
      </dl>
    </section>
  )
}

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

  const [chipProfile] = await db
    .select()
    .from(userChipProfile)
    .where(eq(userChipProfile.userId, sessionUser.id))
    .limit(1)

  const atlassianLinked =
    configuredProviders.includes("atlassian") &&
    (linked === "atlassian" ||
      (await db
        .select({ id: account.id })
        .from(account)
        .where(
          and(
            eq(account.userId, sessionUser.id),
            eq(account.providerId, "atlassian"),
          ),
        )
        .limit(1)
        .then((r) => r.length > 0)))

  return (
    <>
      <AvatarPicker
        name={profile.name}
        seed={profile.seed ?? sessionUser.id}
        style={profile.style}
      />
      <DisplayNameForm currentName={profile.name} />
      <ChipsCard profile={chipProfile} />
      {linked === "atlassian" && <p role="status">Atlassian connected</p>}
      {configuredProviders.includes("atlassian") && (
        <ConnectAtlassian isConnected={atlassianLinked} />
      )}
    </>
  )
}
