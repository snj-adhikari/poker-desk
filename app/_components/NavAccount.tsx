import { headers } from "next/headers"
import { Button } from "@/components/ui/Button"
import { auth } from "@/lib/auth"
import { AccountMenu } from "./AccountMenu"
import styles from "./NavAccount.module.css"

export async function NavAccount() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || session.user.isAnonymous) {
    return (
      <div role="group" aria-label="Account" className={styles.auth}>
        <span className={styles.authLabel} aria-hidden="true">
          Account
        </span>
        <Button href="/sign-in" variant="ghost" size="sm">
          Sign in
        </Button>
        <Button href="/sign-up" size="sm">
          Sign up
        </Button>
      </div>
    )
  }
  return (
    <AccountMenu
      name={session.user.name}
      avatarSeed={session.user.avatarSeed ?? undefined}
      avatarStyle={session.user.avatarStyle}
    />
  )
}
