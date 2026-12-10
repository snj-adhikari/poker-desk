import type { SocialProvider } from "@/lib/auth"
import { safeCallbackURL } from "@/lib/safe-callback"

export const PENDING_LINK_KEY = "pending-link"

export function socialProvider(value: unknown): SocialProvider | undefined {
  return value === "google" ||
    value === "github" ||
    value === "microsoft" ||
    value === "atlassian"
    ? value
    : undefined
}

export function socialErrorCallbackURL(
  provider: SocialProvider,
  callbackURL?: string,
) {
  const params = new URLSearchParams({ provider })
  const target = safeCallbackURL(callbackURL)
  if (target !== "/") params.set("callbackURL", target)
  return `/sign-in?${params}`
}

export const PROVIDER_LABELS: Record<SocialProvider, string> = {
  google: "Google",
  github: "GitHub",
  microsoft: "Microsoft",
  atlassian: "Atlassian",
}

export function signInErrorMessage(code: string, provider?: SocialProvider) {
  const label = provider && PROVIDER_LABELS[provider]
  const signIn = label ? `${label} sign-in` : "sign-in"
  const account = label ? `${label} account` : "social account"
  switch (code) {
    case "account_not_linked":
      return "This email is already used with a different sign-in method. Sign in to your existing account with that method."
    case "email_does_not_match":
      return `The ${label ?? "provider"} email does not match your account email. Use the same email for both accounts.`
    case "account_already_linked_to_different_user":
      return `That ${account} is already connected to another account.`
    case "linking_unavailable":
      return `${label ?? "Social"} sign-in is temporarily unavailable. Try again later.`
    case "state_mismatch":
    case "state_not_found":
      return "The sign-in request expired or could not be verified. Please try again in the same browser."
    case "access_denied":
      return `${label ? signIn : "Sign-in"} was cancelled or access was denied. Please try again.`
    case "email_not_found":
      return `${label ?? "The provider"} didn't share an email address. Allow email access or use another sign-in method.`
    case "unable_to_get_user_info":
      return `We couldn't read your ${label ?? "social"} profile. Please try again.`
    case "invalid_code":
    case "no_code":
      return `The ${signIn} code was invalid or expired. Please try again.`
    case "unable_to_link_account":
      return `We couldn't connect your ${account}. Please try again.`
    case "signup_disabled":
      return `There's no account for that ${label ?? "social"} email yet. Create an account first.`
    case "internal_server_error":
      return `Something went wrong on our side during ${signIn}. Please try again.`
    default:
      return undefined
  }
}

export function reportableCode(code: string) {
  return /^[a-z0-9_]{1,64}$/i.test(code) ? code : "unknown"
}
