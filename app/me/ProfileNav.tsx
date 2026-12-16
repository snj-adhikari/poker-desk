"use client"

import { Suspense } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import clsx from "clsx"
import utilStyles from "@/styles/utilities.module.css"
import { PROFILE_SECTIONS } from "./sections"
import styles from "./ProfileNav.module.css"

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Profile sections" className={styles.nav}>
      <ul className={styles.list}>
        {PROFILE_SECTIONS.map((section) => {
          const active = pathname === section.href
          return (
            <li key={section.slug}>
              <Link
                href={section.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  styles.link,
                  active && styles.active,
                  utilStyles.focusRing,
                )}
              >
                {section.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function ActiveNav() {
  return <NavList pathname={usePathname()} />
}

export function ProfileNav() {
  return (
    <Suspense fallback={<NavList pathname={null} />}>
      <ActiveNav />
    </Suspense>
  )
}
