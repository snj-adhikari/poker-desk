import { Suspense } from "react"
import { HomeContent } from "./_components/HomeContent"
import styles from "./page.module.css"

export default function Home() {
  return (
    <Suspense fallback={<main className={styles.hero}>Loading…</main>}>
      <HomeContent />
    </Suspense>
  )
}
