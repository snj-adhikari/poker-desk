"use client"

import type { Route } from "next"
import { usePathname } from "next/navigation"
import clsx from "clsx"
import { HoverPrefetchLink } from "@/components/ui/HoverPrefetchLink"
import styles from "@/components/ui/NavBar.module.css"

export function MySpacesLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname()
  const active =
    pathname === "/spaces" ||
    pathname === href ||
    pathname.startsWith(`${href}/`)

  return (
    <HoverPrefetchLink
      href={href as Route}
      className={clsx(styles.link, active && styles.active)}
      aria-current={active ? "page" : undefined}
    >
      {label}
    </HoverPrefetchLink>
  )
}
