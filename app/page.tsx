import { Badge } from "@/components/ui/Badge"
import { configuredProviders } from "@/lib/auth"
import { RoomEntry } from "./_components/RoomEntry"
import { SignInButtons } from "./_components/SignInButtons"
import styles from "./page.module.css"

export default function Home() {
  return (
    <main className={styles.hero}>
      <Badge>Planning poker</Badge>
      <h1 className={styles.title}>Poker Arena</h1>
      <p className={styles.lede}>
        Estimate tickets together at a live table: pick a card, reveal at once,
        argue the outliers, agree a number.
      </p>
      <RoomEntry />
      <SignInButtons providers={configuredProviders} />
    </main>
  )
}
