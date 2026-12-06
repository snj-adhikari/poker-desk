import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import {
  findSpace,
  findTable,
  ME,
  members,
  space,
  tables,
  tickets,
} from "@/lib/mock"
import { requireUser } from "@/lib/session"
import { getTable, listMembers, listTickets } from "@/lib/spaces/queries"
import { getTablePlay } from "@/lib/tables/queries"
import type { Ticket } from "@/lib/types"
import { LiveTable } from "./LiveTable"

type Props = { params: Promise<{ slug: string; tableId: string }> }

export const generateStaticParams = () =>
  tables.map((t) => ({ slug: space.slug, tableId: t.id }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const table = findTable((await params).tableId)
  return { title: `${table?.name ?? "Table"} · Poker Arena` }
}

export default function TablePage({ params }: Props) {
  return (
    <Suspense>
      <TableView params={params} />
    </Suspense>
  )
}

async function TableView({ params }: Props) {
  const { slug, tableId } = await params
  const demoSpace = findSpace(slug)
  const demoTable = findTable(tableId)
  if (demoSpace && demoTable)
    return (
      <LiveTable
        space={demoSpace}
        table={demoTable}
        members={members}
        tickets={tickets.filter((t) => t.tableId === demoTable.id)}
        currentUserId={ME}
        demo
      />
    )

  const user = await requireUser(`/s/${slug}/t/${tableId}`)
  const found = await getTable(slug, tableId, user.id)
  if (!found) notFound()
  const [people, rows] = await Promise.all([
    listMembers(found.space.id),
    listTickets(found.table.id),
  ])
  const play = await getTablePlay(found.table.id, user.id, rows)
  const realTickets: Ticket[] = rows.map((t) => ({
    id: t.id,
    tableId: t.tableId,
    jiraKey: t.jiraKey ?? undefined,
    title: t.title,
    url: t.url ?? undefined,
    order: t.order,
    finalEstimate: t.finalEstimate ?? undefined,
  }))

  return (
    <LiveTable
      space={{ ...found.space, createdBy: found.space.createdBy ?? "" }}
      table={{
        ...found.table,
        spaceId: found.space.id,
        dealerId: found.table.dealerId ?? "",
      }}
      members={people.map((m) => ({
        userId: m.userId,
        spaceId: found.space.id,
        name: m.name,
        role: m.role,
        avatarSeed: m.avatarSeed ?? m.name,
        avatarStyle: m.avatarStyle ?? "",
      }))}
      tickets={realTickets}
      currentUserId={user.id}
      play={play}
    />
  )
}
