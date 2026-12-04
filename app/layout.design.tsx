import "./globals.css"
import { NavBar } from "@/components/ui/NavBar"
import { AppDocument } from "./_components/AppDocument"

export default function DesignSiteLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AppDocument nav={<NavBar links={false} />}>{children}</AppDocument>
}
