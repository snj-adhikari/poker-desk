import type { Metadata } from "next"
import { notFound } from "next/navigation"
import {
  findSpace,
  findTable,
  members,
  space,
  tables,
  tickets,
} from "@/lib/mock"
import { LiveTable } from "./LiveTable"

type Props = { params: Promise<{ slug: string; tableId: string }> }

export const generateStaticParams = () =>
  tables.map((t) => ({ slug: space.slug, tableId: t.id }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const table = findTable((await params).tableId)
  return { title: `${table?.name ?? "Table"} · Poker Arena` }
}

export default async function TablePage({ params }: Props) {
  const { slug, tableId } = await params
  const found = findSpace(slug)
  const table = findTable(tableId)
  if (!found || !table) notFound()

  return (
    <LiveTable
      space={found}
      table={table}
      members={members}
      tickets={tickets.filter((t) => t.tableId === table.id)}
    />
  )
}
