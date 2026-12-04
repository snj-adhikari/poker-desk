import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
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
      <SignInButtons />
      <Button href="/design-system" variant="ghost">
        See the design system
      </Button>
    </main>
  )
}
