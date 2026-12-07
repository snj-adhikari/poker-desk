import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { getSession } from "@/lib/session"
import { findSharedTable } from "@/lib/tables/access"
import { JoinForm } from "./JoinForm"
import styles from "./page.module.css"

export const metadata: Metadata = {
  title: "Join a table · Poker Arena",
  referrer: "no-referrer",
}

export default function JoinPage({
  params,
}: {
  params: Promise<{ shareToken: string }>
}) {
  return (
    <Suspense>
      <JoinView params={params} />
    </Suspense>
  )
}

async function JoinView({
  params,
}: {
  params: Promise<{ shareToken: string }>
}) {
  const { shareToken } = await params
  const [found, session] = await Promise.all([
    findSharedTable(shareToken),
    getSession(),
  ])
  if (!found) notFound()
  return (
    <main className={styles.page}>
      <JoinForm
        token={shareToken}
        tableName={found.table.name}
        signedIn={!!session}
        anonymous={!!session?.user.isAnonymous}
      />
    </main>
  )
}
