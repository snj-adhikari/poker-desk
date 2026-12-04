import type { Metadata } from "next"
import { Suspense } from "react"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { NavBar } from "@/components/ui/NavBar"
import { Toaster } from "@/components/ui/Toast"
import { appearanceScript } from "@/lib/appearance"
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
    <html
      lang="en"
      data-theme="arena"
      data-accent="default"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceScript }} />
      </head>
      <body>
        <ThemeProvider>
          <NavBar
            account={
              <Suspense>
                <NavAccount />
              </Suspense>
            }
          />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
