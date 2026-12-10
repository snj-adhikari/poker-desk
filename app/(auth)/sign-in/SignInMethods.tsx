import Link from "next/link"
import { SignInButtons } from "@/app/_components/SignInButtons"
import { configuredProviders } from "@/lib/auth"
import { safeCallbackURL } from "@/lib/safe-callback"
import {
  PROVIDER_LABELS,
  reportableCode,
  signInErrorMessage,
  socialProvider,
} from "@/lib/social-error"
import { SignInForm } from "../_components/SignInForm"
import { QueueAtlassianLink } from "./QueueAtlassianLink"
import styles from "../auth.module.css"

export async function SignInMethods({
  searchParams,
}: {
  searchParams: PageProps<"/sign-in">["searchParams"]
}) {
  const { callbackURL, error, provider } = await searchParams
  const validProvider = socialProvider(provider)
  const isAtlassian = validProvider === "atlassian"
  const linkAtlassian = isAtlassian && error === "account_not_linked"
  const target = linkAtlassian
    ? "/me"
    : safeCallbackURL(typeof callbackURL === "string" ? callbackURL : undefined)
  const providers = linkAtlassian
    ? configuredProviders.filter((p) => p === "google")
    : configuredProviders
  return (
    <>
      {linkAtlassian && <QueueAtlassianLink />}
      {typeof error === "string" && error && (
        <div role="alert" className={styles.note}>
          {linkAtlassian
            ? "This email is already used with a different sign-in method. Sign in once with it and we'll connect Atlassian for you."
            : (signInErrorMessage(error, validProvider) ?? (
                <>
                  We couldn’t complete that{" "}
                  {validProvider ? `${PROVIDER_LABELS[validProvider]} ` : ""}
                  sign-in. Please try again.{" "}
                  <small>Error code: {reportableCode(error)}</small>
                </>
              ))}
        </div>
      )}
      <SignInForm callbackURL={target} />
      {providers.length > 0 && <p className={styles.or}>or</p>}
      <SignInButtons
        providers={providers}
        callbackURL={target}
        fallbackLink={false}
        appearance="icons"
      />
      <div className={styles.links}>
        {!linkAtlassian && <Link href="/sign-up">Create an account</Link>}
        <Link href="/forgot-password">Forgot password?</Link>
      </div>
    </>
  )
}
