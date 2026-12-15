import clsx from "clsx"
import Image from "next/image"
import { HoverPrefetchLink } from "./HoverPrefetchLink"
import { demoTableHref } from "@/lib/mock"
import { AccentPicker, ThemePicker } from "./AppearancePicker"
import { ModeToggle } from "./ModeToggle"
import { NavMenu } from "./NavMenu"
import styles from "./NavBar.module.css"

export function NavBar({
  account,
  primary,
  links = true,
}: {
  account?: React.ReactNode
  primary?: React.ReactNode
  links?: boolean
}) {
  const showDesignSystem = process.env.VERCEL_ENV !== "production"
  return (
    <header className={styles.bar}>
      <HoverPrefetchLink href="/" className={styles.brand}>
        <Image
          src="/brand/poker-arena-mark.svg"
          width={36}
          height={36}
          alt=""
        />
        Poker Arena
      </HoverPrefetchLink>
      {links && (showDesignSystem || primary) ? (
        <nav aria-label="Main" className={styles.links}>
          {primary}
          {showDesignSystem && (
            <HoverPrefetchLink
              href="/design-system"
              className={clsx(styles.link, styles.designLink)}
            >
              Design system
            </HoverPrefetchLink>
          )}
        </nav>
      ) : (
        <span className={styles.links} />
      )}
      <NavMenu>
        {links && (
          <HoverPrefetchLink href={demoTableHref} className={styles.demo}>
            See demo
          </HoverPrefetchLink>
        )}
        <ThemePicker className={styles.row} />
        <AccentPicker className={styles.row} />
        <ModeToggle labelled />
        {account}
      </NavMenu>
    </header>
  )
}
