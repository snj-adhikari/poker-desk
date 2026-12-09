import { headers } from "next/headers"
import { Avatar } from "@/components/ui/Avatar"
import { Button } from "@/components/ui/Button"
import { auth } from "@/lib/auth"
import { SignOutButton } from "./SignOutButton"
import styles from "./NavAccount.module.css"

export async function NavAccount() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || session.user.isAnonymous) {
    return (
      <Button href="/sign-in" variant="ghost" size="sm">
        Sign in
      </Button>
    )
  }
  return (
    <div className={styles.account}>
      <Avatar
        seed={session.user.avatarSeed ?? undefined}
        style={session.user.avatarStyle}
        name={session.user.name}
        size="sm"
      />
      <span className={styles.name}>{session.user.name}</span>
      <SignOutButton />
    </div>
  )
}
