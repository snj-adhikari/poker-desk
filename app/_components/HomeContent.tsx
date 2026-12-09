import { Badge } from "@/components/ui/Badge"
import { configuredProviders } from "@/lib/auth"
import { getSession } from "@/lib/session"
import { RoomEntry } from "./RoomEntry"
import { SignInButtons } from "./SignInButtons"
import styles from "../page.module.css"

export async function HomeContent() {
  const session = await getSession()
  const account = session && !session.user.isAnonymous ? session.user : null

  return (
    <main className={styles.hero}>
      <Badge>Planning poker</Badge>
      <h1 className={styles.title}>
        {account ? `Welcome back, ${account.name}` : "Poker Arena"}
      </h1>
      <p className={styles.lede}>
        Estimate tickets together at a live table: pick a card, reveal at once,
        argue the outliers, agree a number.
      </p>
      <RoomEntry />
      {!account && <SignInButtons providers={configuredProviders} />}
    </main>
  )
}
