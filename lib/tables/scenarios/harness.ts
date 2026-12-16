import { PGlite } from "@electric-sql/pglite"
import { eq, inArray } from "drizzle-orm"
import { drizzle } from "drizzle-orm/pglite"
import { migrate } from "drizzle-orm/pglite/migrator"

import * as schema from "@/lib/db/schema"

export const DECK = ["1", "2", "3", "5", "8", "13", "?"]

export interface Person {
  id: string
  name: string
  anonymous: boolean
}

export async function createScenarioDb() {
  const client = new PGlite()
  await client.exec("create role anon; create role authenticated;")
  const db = drizzle(client, { schema })
  await migrate(db, { migrationsFolder: "drizzle" })
  return { client, db }
}

export type ScenarioDb = Awaited<ReturnType<typeof createScenarioDb>>["db"]

export async function seedRoom(
  db: ScenarioDb,
  names: string[],
  options: { guests?: string[]; slug?: string } = {},
) {
  const slug = options.slug ?? `room-${crypto.randomUUID().slice(0, 8)}`
  const make = (name: string, anonymous: boolean): Person => ({
    id: crypto.randomUUID(),
    name,
    anonymous,
  })
  const members = names.map((name) => make(name, false))
  const guests = (options.guests ?? []).map((name) => make(name, true))
  await db.insert(schema.user).values(
    [...members, ...guests].map((p) => ({
      id: p.id,
      name: p.name,
      email: `${p.id}@example.com`,
      isAnonymous: p.anonymous,
    })),
  )
  const [created] = await db
    .insert(schema.space)
    .values({
      name: "Room",
      slug,
      unit: "hours",
      deck: DECK,
      createdBy: members[0].id,
    })
    .returning({ id: schema.space.id })
  await db.insert(schema.spaceMember).values(
    members.map((p, i) => ({
      spaceId: created.id,
      userId: p.id,
      role: i === 0 ? ("admin" as const) : ("member" as const),
    })),
  )
  const [table] = await db
    .insert(schema.pokerTable)
    .values({
      spaceId: created.id,
      name: "Table",
      visibility: "public",
      dealerId: members[0].id,
      createdBy: members[0].id,
    })
    .returning({ id: schema.pokerTable.id })
  const people = Object.fromEntries(
    [...members, ...guests].map((p) => [p.name, p]),
  )
  return { slug, spaceId: created.id, tableId: table.id, people, members }
}

export async function addTickets(
  db: ScenarioDb,
  tableId: string,
  titles: string[],
  firstOrder = 1,
) {
  const rows = await db
    .insert(schema.ticket)
    .values(
      titles.map((title, i) => ({ tableId, title, order: firstOrder + i })),
    )
    .returning({ id: schema.ticket.id })
  return rows.map((r) => r.id)
}

export async function balances(db: ScenarioDb, tableId: string) {
  const rows = await db
    .select()
    .from(schema.tableChipBalance)
    .where(eq(schema.tableChipBalance.tableId, tableId))
  return Object.fromEntries(rows.map((r) => [r.userId, r.balance]))
}

export async function profiles(db: ScenarioDb, userIds: string[]) {
  const rows = await db
    .select()
    .from(schema.userChipProfile)
    .where(inArray(schema.userChipProfile.userId, userIds))
  return Object.fromEntries(rows.map((r) => [r.userId, r]))
}
