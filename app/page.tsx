import { Suspense } from "react"
import { HomeContent } from "./_components/HomeContent"
import styles from "./page.module.css"

async function HomeWithParams({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"]
}) {
  const { error } = await searchParams
  return <HomeContent error={typeof error === "string" ? error : undefined} />
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<main className={styles.hero}>Loading…</main>}>
      <HomeWithParams searchParams={searchParams} />
    </Suspense>
  )
}
