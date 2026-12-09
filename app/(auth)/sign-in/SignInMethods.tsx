import Link from "next/link"
import { SignInButtons } from "@/app/_components/SignInButtons"
import { configuredProviders } from "@/lib/auth"
import { safeCallbackURL } from "@/lib/safe-callback"
import { socialProvider } from "@/lib/social-error"
import { SignInForm } from "../_components/SignInForm"
import styles from "../auth.module.css"

export async function SignInMethods({
  searchParams,
}: {
  searchParams: PageProps<"/sign-in">["searchParams"]
}) {
  const { callbackURL, error, provider } = await searchParams
  const isAtlassian = socialProvider(provider) === "atlassian"
  const target = safeCallbackURL(
    typeof callbackURL === "string" ? callbackURL : undefined,
  )
  return (
    <>
      {typeof error === "string" && error && (
        <div role="alert" className={styles.note}>
          {error === "account_not_linked" ? (
            <>
              Sign in to your existing account first.
              {isAtlassian && (
                <>
                  {" "}
                  To connect Atlassian, visit your{" "}
                  <Link href="/me">profile</Link>.
                </>
              )}
            </>
          ) : error === "email_does_not_match" ? (
            isAtlassian ? (
              "The Atlassian email does not match your account email. Use the same email for both accounts."
            ) : (
              "The provider email does not match your account email. Use the same email for both accounts."
            )
          ) : error === "account_already_linked_to_different_user" ? (
            isAtlassian ? (
              "That Atlassian account is already connected to another account."
            ) : (
              "That social account is already connected to another account."
            )
          ) : error === "linking_unavailable" ? (
            isAtlassian ? (
              "Atlassian sign-in is temporarily unavailable. Try again later."
            ) : (
              "Social sign-in is temporarily unavailable. Try again later."
            )
          ) : error === "state_mismatch" || error === "state_not_found" ? (
            "The sign-in request expired or could not be verified. Please try again in the same browser."
          ) : error === "access_denied" ? (
            "Sign-in was cancelled or access was denied. Please try again."
          ) : (
            "We couldn’t complete that sign-in. Please try again."
          )}
        </div>
      )}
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
