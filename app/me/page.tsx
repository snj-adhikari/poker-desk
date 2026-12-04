import type { Metadata } from "next"
import { AvatarPicker } from "./AvatarPicker"
import styles from "../shell.module.css"

export const metadata: Metadata = { title: "Me · Poker Arena" }

export default function MePage() {
  return (
    <main className={styles.page}>
      <h1>Me</h1>
      <AvatarPicker />
    </main>
  )
}
