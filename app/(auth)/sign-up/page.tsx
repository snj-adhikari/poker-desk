import type { Metadata } from "next"
import Link from "next/link"
import { SignUpForm } from "../_components/SignUpForm"
import styles from "../auth.module.css"

export const metadata: Metadata = { title: "Create account · Poker Arena" }

export default function SignUpPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Create account</h1>
      <p className={styles.note}>
        You&apos;ll get a random avatar when your account is created. You can
        change it later.
      </p>
      <SignUpForm />
      <div className={styles.links}>
        <Link href="/sign-in">Already have an account? Sign in</Link>
      </div>
    </main>
  )
}
