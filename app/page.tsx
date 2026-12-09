import { Suspense } from "react"
import { HomeRoute } from "./_components/HomeRoute"
import styles from "./page.module.css"

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<main className={styles.hero}>Loading…</main>}>
      <HomeRoute searchParams={searchParams} />
    </Suspense>
  )
}
