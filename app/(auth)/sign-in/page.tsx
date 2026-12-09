import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { SignInButtons } from "@/app/_components/SignInButtons"
import { configuredProviders } from "@/lib/auth"
import { safeCallbackURL } from "@/lib/safe-callback"
import { SignInForm } from "../_components/SignInForm"
import styles from "../auth.module.css"

export const metadata: Metadata = { title: "Sign in · Poker Arena" }

async function SignInMethods({
  searchParams,
}: {
  searchParams: PageProps<"/sign-in">["searchParams"]
}) {
  const { callbackURL } = await searchParams
  const target = safeCallbackURL(
    typeof callbackURL === "string" ? callbackURL : undefined,
  )
  return (
    <>
      <SignInForm callbackURL={target} />
      {configuredProviders.length > 0 && <p className={styles.or}>or</p>}
      <SignInButtons
        providers={configuredProviders}
        callbackURL={target}
        fallbackLink={false}
        appearance="icons"
      />
    </>
  )
}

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
