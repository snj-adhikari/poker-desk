import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { SignInMethods } from "./SignInMethods"
import styles from "../auth.module.css"

export const metadata: Metadata = { title: "Sign in · Poker Arena" }

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Sign in</h1>
      <Suspense>
        <SignInMethods searchParams={searchParams} />
      </Suspense>
      <div className={styles.links}>
        <Link href="/sign-up">Create an account</Link>
        <Link href="/forgot-password">Forgot password?</Link>
      </div>
    </main>
  )
}
