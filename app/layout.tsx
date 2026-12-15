import type { Metadata } from "next"
import { Suspense } from "react"
import "./globals.css"
import { NavBar } from "@/components/ui/NavBar"
import { AppDocument } from "./_components/AppDocument"
import { NavAccount } from "./_components/NavAccount"
import { NavSpaces } from "./_components/NavSpaces"

const description =
  "Bring your team to the table and estimate work together with planning poker."

export const metadata: Metadata = {
  metadataBase: new URL("https://poker.notjustweb.com"),
  title: "Poker Arena",
  description,
  openGraph: {
    title: "Poker Arena",
    description,
    type: "website",
    images: [{ url: "/brand/social-preview.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Poker Arena",
    description,
    images: ["/brand/social-preview.png"],
  },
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
          primary={
            <Suspense>
              <NavSpaces />
            </Suspense>
          }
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
