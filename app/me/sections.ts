import type { Route } from "next"

export interface ProfileSection {
  slug: string
  label: string
  href: Route
}

export const PROFILE_SECTIONS: ProfileSection[] = [
  { slug: "account", label: "Account", href: "/me/account" as Route },
  { slug: "chips", label: "Chips", href: "/me/chips" as Route },
  { slug: "stats", label: "Rounds and stats", href: "/me/stats" as Route },
  { slug: "charts", label: "Charts", href: "/me/charts" as Route },
  { slug: "spaces", label: "Spaces", href: "/me/spaces" as Route },
]
