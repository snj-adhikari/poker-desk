import type { Metadata } from "next"
import { DevUiShell } from "./design-system/_shell"

export const metadata: Metadata = { title: "Design system · Poker Arena" }

export default function DesignSitePage() {
  return <DevUiShell />
}
