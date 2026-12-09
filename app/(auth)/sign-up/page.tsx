import type { Metadata } from "next"
import Link from "next/link"
import { SignInButtons } from "@/app/_components/SignInButtons"
import { configuredProviders } from "@/lib/auth"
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
      {configuredProviders.length > 0 && <p className={styles.or}>or</p>}
      <SignInButtons
        providers={configuredProviders}
        fallbackLink={false}
        appearance="icons"
      />
      <div className={styles.links}>
        <Link href="/sign-in">Already have an account? Sign in</Link>
      </div>
    </main>
  )
}
