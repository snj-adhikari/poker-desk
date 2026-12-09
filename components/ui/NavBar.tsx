import Link from "next/link"
import Image from "next/image"
import { demoTableHref } from "@/lib/mock"
import { AccentPicker, ThemePicker } from "./AppearancePicker"
import { ModeToggle } from "./ModeToggle"
import styles from "./NavBar.module.css"

export function NavBar({
  account,
  links = true,
}: {
  account?: React.ReactNode
  links?: boolean
}) {
  const showDesignSystem = process.env.VERCEL_ENV !== "production"
  return (
    <header className={styles.bar}>
      <Link href="/" className={styles.brand}>
        <Image
          src="/brand/poker-arena-mark.svg"
          width={36}
          height={36}
          alt=""
        />
        Poker Arena
      </Link>
      {links ? (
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
      ) : (
        <span className={styles.links} />
      )}
      <div className={styles.controls}>
        {links && (
          <Link href={demoTableHref} className={styles.demo}>
            See demo
          </Link>
        )}
        {account}
        <ThemePicker />
        <AccentPicker />
        <ModeToggle />
      </div>
    </header>
  )
}
