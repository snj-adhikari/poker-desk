import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ResetPasswordForm } from "../../_components/ResetPasswordForm"
import styles from "../../auth.module.css"

export const metadata: Metadata = { title: "Reset password · Poker Arena" }

async function TokenForm({
  params,
}: {
  params: PageProps<"/reset-password/[token]">["params"]
}) {
  const { token } = await params
  return <ResetPasswordForm token={token} />
}

export default function ResetPasswordTokenPage({
  params,
}: PageProps<"/reset-password/[token]">) {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Reset password</h1>
      <Suspense>
        <TokenForm params={params} />
      </Suspense>
      <div className={styles.links}>
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    </main>
  )
}
