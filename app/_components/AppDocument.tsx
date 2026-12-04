import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/Toast"
import { appearanceScript } from "@/lib/appearance"

export function AppDocument({
  nav,
  children,
}: {
  nav: React.ReactNode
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
          {nav}
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
