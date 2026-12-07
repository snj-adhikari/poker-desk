import { Suspense } from "react"

import { getSession } from "@/lib/session"
import styles from "../page.module.css"
import { CreateForm } from "./CreateForm"

async function CreateTable() {
  const session = await getSession()
  return (
    <CreateForm
      signedIn={!!session}
      anonymous={!!session?.user.isAnonymous}
    />
  )
}

export default function CreateTablePage() {
  return (
    <main className={styles.hero}>
      <Suspense>
        <CreateTable />
      </Suspense>
    </main>
  )
}
