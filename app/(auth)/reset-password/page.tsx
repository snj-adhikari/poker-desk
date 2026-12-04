import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ResetPasswordForm } from "../_components/ResetPasswordForm"
import styles from "../auth.module.css"

export const metadata: Metadata = { title: "Reset password · Poker Arena" }

async function TokenForm({
  searchParams,
}: {
  searchParams: PageProps<"/reset-password">["searchParams"]
}) {
  const { token, error } = await searchParams
  const valid = typeof token === "string" && !error
  return <ResetPasswordForm token={valid ? token : undefined} />
}

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/reset-password">) {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Reset password</h1>
      <Suspense>
        <TokenForm searchParams={searchParams} />
      </Suspense>
      <div className={styles.links}>
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    </main>
  )
}
