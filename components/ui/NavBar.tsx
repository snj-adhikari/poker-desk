import Link from "next/link"
import { AccentPicker, ThemePicker } from "./AppearancePicker"
import { ModeToggle } from "./ModeToggle"
import styles from "./NavBar.module.css"

export function NavBar({ account }: { account?: React.ReactNode }) {
  const showDesignSystem = process.env.VERCEL_ENV !== "production"
  return (
    <header className={styles.bar}>
      <Link href="/" className={styles.brand}>
        Poker Arena
      </Link>
      <nav aria-label="Main" className={styles.links}>
        <Link href="/spaces" className={styles.link}>
          Spaces
        </Link>
        <Link href="/me" className={styles.link}>
          Me
        </Link>
        {showDesignSystem && (
          <Link href="/design-system" className={styles.link}>
            Design system
          </Link>
        )}
      </nav>
      <div className={styles.controls}>
        {account}
        <ThemePicker />
        <AccentPicker />
        <ModeToggle />
      </div>
    </header>
  )
}
