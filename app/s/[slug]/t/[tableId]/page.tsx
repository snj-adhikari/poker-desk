import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cookies } from "next/headers"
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
import { requireTableUser } from "@/lib/session"
import { listMembers, listTablePeople, listTickets } from "@/lib/spaces/queries"
import { canJoinTable, shareCookieName } from "@/lib/tables/access"
import { getTablePlay } from "@/lib/tables/queries"
import { getOrAssignSuits } from "@/lib/tables/suits"
import type { Ticket } from "@/lib/types"
import { NameForm } from "@/app/_components/NameForm"
import { renameTable } from "@/lib/spaces/actions"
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

  const user = await requireTableUser(`/s/${slug}/t/${tableId}`)
  const token = (await cookies()).get(shareCookieName(tableId))?.value
  const found = await canJoinTable(slug, tableId, user, token)
  if (!found) notFound()
  const [spaceMembers, participants, rows] = await Promise.all([
    found.isSpaceMember ? listMembers(found.space.id) : Promise.resolve([]),
    listTablePeople(found.table.id, found.table.dealerId, user.id),
    listTickets(found.table.id),
  ])
  const people = [
    ...spaceMembers,
    ...participants
      .filter(
        (person) =>
          !spaceMembers.some((member) => member.userId === person.userId),
      )
      .map((person) => ({ ...person, role: "member" as const })),
  ]
  const [play, suits] = await Promise.all([
    getTablePlay(found.table.id, user.id),
    getOrAssignSuits(
      found.table.id,
      people.map((p) => p.userId),
    ),
  ])
  const realTickets: Ticket[] = rows.map((t) => ({
    id: t.id,
    tableId: t.tableId,
    jiraKey: t.jiraKey ?? undefined,
    title: t.title,
    description: t.description ?? undefined,
    url: t.url ?? undefined,
    order: t.order,
    finalEstimate: t.finalEstimate ?? undefined,
  }))

  return (
    <LiveTable
      space={{ ...found.space, createdBy: found.space.createdBy ?? "" }}
      table={{
        id: found.table.id,
        name: found.table.name,
        kind: found.table.kind,
        status: found.table.status,
        visibility: found.table.visibility,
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
      titleAction={
        found.table.createdBy === user.id && (
          <NameForm
            rename
            action={renameTable.bind(null, found.space.slug, found.table.id)}
            trigger="Rename room"
            title="Rename room"
            label="Room name"
            hint="Links keep working"
            maxLength={60}
            defaultValue={found.table.name}
          />
        )
      }
      play={play}
      suits={suits}
    />
  )
}
