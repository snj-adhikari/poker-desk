import type { Metadata } from "next"
import Link from "next/link"
import { ForgotPasswordForm } from "../_components/ForgotPasswordForm"
import styles from "../auth.module.css"

export const metadata: Metadata = { title: "Forgot password · Poker Arena" }

export default function ForgotPasswordPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Forgot password</h1>
      <ForgotPasswordForm />
      <div className={styles.links}>
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    </main>
  )
}
