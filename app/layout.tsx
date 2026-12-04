import type { Metadata } from "next"
import { Suspense } from "react"
import "./globals.css"
import { NavBar } from "@/components/ui/NavBar"
import { AppDocument } from "./_components/AppDocument"
import { NavAccount } from "./_components/NavAccount"

export const metadata: Metadata = {
  title: "Poker Arena",
  description: "Planning poker that feels like a game.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AppDocument
      nav={
        <NavBar
          account={
            <Suspense>
              <NavAccount />
            </Suspense>
          }
        />
      }
    >
      {children}
    </AppDocument>
  )
}
