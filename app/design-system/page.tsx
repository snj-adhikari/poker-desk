import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DevUiShell } from "./_shell"

export const metadata: Metadata = { title: "Design system · Poker Arena" }

export default function DesignSystemPage() {
  if (process.env.VERCEL_ENV === "production") notFound()
  return <DevUiShell />
}
