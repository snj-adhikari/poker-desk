import type { Metadata } from "next"
import type { ReactNode } from "react"
import { ProfileNav } from "./ProfileNav"
import styles from "./me.module.css"

export const metadata: Metadata = { title: "Profile · Poker Arena" }

export default function MeLayout({ children }: { children: ReactNode }) {
  return (
    <main className={styles.page}>
      <h1>Profile</h1>
      <div className={styles.shell}>
        <ProfileNav />
        <div className={styles.content}>{children}</div>
      </div>
    </main>
  )
}
