import type { Metadata } from "next"
import { DevUiShell } from "./_shell"

export const metadata: Metadata = { title: "Design system · Poker Arena" }

export default function DesignSystemPage() {
  return <DevUiShell />
}
