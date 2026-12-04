import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { findInvite } from "@/lib/invites/queries"
import { inviteState } from "@/lib/invites/token"
import { requireUser } from "@/lib/session"
import { AcceptInvite } from "./AcceptInvite"
import styles from "../../shell.module.css"

type Props = { params: Promise<{ token: string }> }

export const metadata: Metadata = { title: "Invite · Poker Arena" }

export default function InvitePage({ params }: Props) {
  return (
    <main className={styles.page}>
      <Suspense fallback={<p className={styles.muted}>Loading invite…</p>}>
        <Invite params={params} />
      </Suspense>
    </main>
  )
}

async function Invite({ params }: Props) {
  const { token } = await params
  await requireUser(`/invite/${encodeURIComponent(token)}`)
  const found = await findInvite(token)
  if (!found || inviteState(found) !== "valid") notFound()

  return (
    <section className={styles.section} aria-labelledby="invite">
      <h1 id="invite">Join {found.spaceName}</h1>
      <p className={styles.muted}>
        You have been invited as{" "}
        {found.role === "admin" ? "an admin" : "a member"}.
      </p>
      <div className={styles.wrap}>
        <AcceptInvite token={token} />
      </div>
    </section>
  )
}
