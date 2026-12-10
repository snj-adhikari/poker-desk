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
