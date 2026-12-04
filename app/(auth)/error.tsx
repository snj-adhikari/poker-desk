"use client"

import { Button } from "@/components/ui/Button"
import styles from "./auth.module.css"

export default function AuthError({ reset }: { reset: () => void }) {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Something went wrong</h1>
      <Button onClick={reset}>Try again</Button>
    </main>
  )
}
