// @vitest-environment node
import { eq } from "drizzle-orm"
import { NextRequest } from "next/server"
import { beforeEach, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}))
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: vi.fn(),
}))
vi.mock("@/lib/realtime/server", () => ({
  publishChanged: vi.fn(),
  publishChat: vi.fn(),
}))

const cloudId = "3a9bc3e2-25a4-4c03-9ca4-d3a6a6599598"
const state = vi.hoisted(() => ({
  user: null as { id: string; anonymous: boolean } | null,
  tableId: "",
  slug: "",
}))
vi.mock("@/lib/session", () => {
  const current = async () => ({
    id: state.user!.id,
    isAnonymous: state.user!.anonymous,
  })
  return { requireTableUser: current, requireFreshTableUser: current }
})
vi.mock("@/lib/db/client", async () => {
  const { createScenarioDb } = await import("./harness")
  return { db: (await createScenarioDb()).db }
})
vi.mock("@/lib/jira/client", () => ({
  createJiraReadClient: () => ({
    listAccessibleResources: async () => [
      { id: cloudId, url: "https://team.atlassian.net" },
    ],
    listBoardIssues: async () =>
      [1, 2, 3, 4, 5].map((n) => ({
        key: `PA-${n}`,
        fields: { summary: `Ticket ${n}`, issuetype: { name: "Task" } },
      })),
  }),
}))
vi.mock("@/lib/jira/store", () => ({
  loadGrant: async () => ({
    userId: state.user!.id,
    sessionId: "session",
    slug: state.slug,
    tableId: state.tableId,
    accessToken: "token",
    expiresAt: Date.now() + 60000,
  }),
}))
vi.mock("@/lib/jira/request", async () => {
  const { canJoinTable } = await import("@/lib/tables/access")
  return {
    jiraConfig: () => ({
      redirectUri: "https://poker.example/api/jira/callback",
      encryptionKey: Buffer.alloc(32, 7).toString("base64"),
    }),
    dealerForRequest: async (
      _request: unknown,
      slug: string,
      tableId: string,
    ) => {
      const viewer = { id: state.user!.id, isAnonymous: state.user!.anonymous }
      const found = await canJoinTable(slug, tableId, viewer)
      if (!found || found.table.dealerId !== viewer.id) return null
      return {
        session: { user: viewer, session: { id: "session" } },
        found,
      }
    },
  }
})

import { POST } from "@/app/api/jira/import/route"
import { db as rawDb } from "@/lib/db/client"
import * as s from "@/lib/db/schema"
import * as actions from "@/lib/tables/actions"
import { balances, seedRoom, type ScenarioDb } from "./harness"

const db = rawDb as unknown as ScenarioDb

const importAs = (
  room: Awaited<ReturnType<typeof seedRoom>>,
  who: string,
  mode: "replace" | "add",
  keys: string[],
) => {
  state.user = room.people[who]
  state.slug = room.slug
  state.tableId = room.tableId
  return POST(
    new NextRequest("https://poker.example/api/jira/import", {
      method: "POST",
      headers: {
        origin: "https://poker.example",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        slug: room.slug,
        tableId: room.tableId,
        cloudId,
        boardId: 1,
        source: "board",
        mode,
        keys,
      }),
    }),
  )
}

const keysOf = async (tableId: string) =>
  (
    await db
      .select({ key: s.ticket.jiraKey, order: s.ticket.order })
      .from(s.ticket)
      .where(eq(s.ticket.tableId, tableId))
      .orderBy(s.ticket.order)
  ).map((t) => `${t.key}:${t.order}`)

async function room() {
  const r = await seedRoom(db, ["Ana", "Ben", "Cy"])
  expect(
    await (await importAs(r, "Ana", "add", ["PA-1", "PA-2", "PA-3"])).json(),
  ).toEqual({ imported: 3, skipped: 0, removed: 0 })
  const tickets = await db
    .select()
    .from(s.ticket)
    .where(eq(s.ticket.tableId, r.tableId))
    .orderBy(s.ticket.order)
  return { r, ids: tickets.map((t) => t.id) }
}

async function finaliseFirst(
  r: Awaited<ReturnType<typeof seedRoom>>,
  ticketId: string,
) {
  state.user = r.people.Ana
  await actions.startRound(r.slug, r.tableId, ticketId)
  const [started] = await db
    .select()
    .from(s.round)
    .where(eq(s.round.ticketId, ticketId))
  for (const [name, value] of [
    ["Ana", "3"],
    ["Ben", "5"],
    ["Cy", "5"],
  ]) {
    state.user = r.people[name]
    await actions.castVote(r.slug, r.tableId, {
      roundId: started.id,
      value,
    })
  }
  state.user = r.people.Ana
  await actions.revealRound(r.slug, r.tableId, started.id)
  await actions.finaliseTicket(r.slug, r.tableId, ticketId, "5")
  return started.id
}

beforeEach(() => {
  state.user = null
})

it("replace drops unfinalised tickets, keeps a finalised one with its votes and chips, and adds the rest", async () => {
  const { r, ids } = await room()
  const roundId = await finaliseFirst(r, ids[0])
  const before = await balances(db, r.tableId)

  const response = await importAs(r, "Ana", "replace", ["PA-1", "PA-4", "PA-5"])
  expect(await response.json()).toEqual({ imported: 2, skipped: 1, removed: 2 })
  expect(await keysOf(r.tableId)).toEqual(["PA-1:1", "PA-4:2", "PA-5:3"])
  expect(
    await db
      .select()
      .from(s.ticketFinalise)
      .where(eq(s.ticketFinalise.ticketId, ids[0])),
  ).toHaveLength(1)
  expect(
    await db.select().from(s.vote).where(eq(s.vote.roundId, roundId)),
  ).toHaveLength(3)
  expect(await balances(db, r.tableId)).toEqual(before)
})

it("add keeps everything, skips keys already on the table and appends the new ones in order", async () => {
  const { r, ids } = await room()
  await finaliseFirst(r, ids[0])
  const response = await importAs(r, "Ana", "add", ["PA-2", "PA-4", "PA-5"])
  expect(await response.json()).toEqual({ imported: 2, skipped: 1, removed: 0 })
  expect(await keysOf(r.tableId)).toEqual([
    "PA-1:1",
    "PA-2:2",
    "PA-3:3",
    "PA-4:4",
    "PA-5:5",
  ])
})

it("clear tickets leaves the finalised ticket and its estimate", async () => {
  const { r, ids } = await room()
  await finaliseFirst(r, ids[0])
  state.user = r.people.Ana
  expect(await actions.clearTickets(r.slug, r.tableId)).toEqual({})
  expect(await keysOf(r.tableId)).toEqual(["PA-1:1"])
  const [kept] = await db.select().from(s.ticket).where(eq(s.ticket.id, ids[0]))
  expect(kept.finalEstimate).toBe("5")
})

it("rejects imports from players and leaves the table alone", async () => {
  const { r } = await room()
  for (const who of ["Ben", "Cy"])
    for (const mode of ["replace", "add"] as const) {
      const response = await importAs(r, who, mode, ["PA-4"])
      expect(response.status).toBe(403)
    }
  expect(await keysOf(r.tableId)).toEqual(["PA-1:1", "PA-2:2", "PA-3:3"])
})

it("refunds the blinds of an unrevealed round when replace removes its ticket", async () => {
  const { r, ids } = await room()
  state.user = r.people.Ana
  await actions.startRound(r.slug, r.tableId, ids[1])
  const [started] = await db
    .select()
    .from(s.round)
    .where(eq(s.round.ticketId, ids[1]))
  for (const who of ["Ben", "Cy"]) {
    state.user = r.people[who]
    await actions.castVote(r.slug, r.tableId, {
      roundId: started.id,
      value: "5",
    })
  }
  expect(Object.values(await balances(db, r.tableId))).toEqual([998, 998])

  await importAs(r, "Ana", "replace", ["PA-4"])
  const after = await balances(db, r.tableId)
  expect(Object.values(after).reduce((a, b) => a + b, 0)).toBe(2000)
  expect(after).toEqual({ [r.people.Ben.id]: 1000, [r.people.Cy.id]: 1000 })
  expect(
    await db
      .select()
      .from(s.roundChipLedger)
      .where(eq(s.roundChipLedger.roundId, started.id)),
  ).toEqual([])
})
