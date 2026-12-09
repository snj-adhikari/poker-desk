import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { configuredProviders } from "@/lib/auth"
import { demoTableHref } from "@/lib/mock"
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
      <Button href="/create-table" size="lg">
        Create a table
      </Button>
      <Button href={demoTableHref} size="lg">
        Try the demo table
      </Button>
      <SignInButtons providers={configuredProviders} />
    </main>
  )
}
