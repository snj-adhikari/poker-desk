import { NextRequest } from "next/server"
import { PgDialect } from "drizzle-orm/pg-core"
import { beforeEach, expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
const dealerForRequest = vi.hoisted(() => vi.fn())
const mocks = vi.hoisted(() => ({
  listAccessibleResources: vi.fn(),
  listBoardIssues: vi.fn(),
  insert: vi.fn(),
  deleteWhere: vi.fn(),
  rows: [] as unknown[][],
}))
vi.mock("@/lib/jira/client", () => ({
  createJiraReadClient: () => ({
    listAccessibleResources: mocks.listAccessibleResources,
    listBoardIssues: mocks.listBoardIssues,
  }),
}))
const loadGrant = vi.hoisted(() => vi.fn())
vi.mock("@/lib/jira/store", () => ({ loadGrant }))
vi.mock("@/lib/jira/request", () => ({
  jiraConfig: () => ({
    redirectUri: "https://poker.example/api/jira/callback",
    encryptionKey: Buffer.alloc(32, 7).toString("base64"),
  }),
  dealerForRequest,
}))
vi.mock("@/lib/db/client", () => ({
  db: {
    transaction: async (run: (tx: unknown) => unknown) =>
      run({
        select: () => {
          const rows = mocks.rows.shift()
          const chain = {
            from: () => chain,
            where: () => chain,
            for: () => Promise.resolve(rows),
            then: (resolve: (value: unknown) => void) => resolve(rows),
          }
          return chain
        },
        insert: () => ({ values: mocks.insert }),
        delete: () => ({
          where: (clause: unknown) => ({
            returning: () => mocks.deleteWhere(clause),
          }),
        }),
      }),
  },
}))
vi.mock("@/lib/realtime/server", () => ({ publishChanged: vi.fn() }))
const refund = vi.hoisted(() => vi.fn())
vi.mock("@/lib/tables/refund", () => ({ refundRemovedTickets: refund }))
import { POST } from "./route"

const tableId = "1324a887-45db-4bf4-8e99-ef0ff456d421"
function request(origin: string) {
  return new NextRequest("https://poker.example/api/jira/import", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({
      slug: "room",
      tableId,
      cloudId: "3a9bc3e2-25a4-4c03-9ca4-d3a6a6599598",
      boardId: 1,
      source: "board",
      keys: ["PA-1"],
    }),
  })
}

it("rejects cross-origin imports", async () => {
  expect((await POST(request("https://evil.example"))).status).toBe(403)
  expect(dealerForRequest).not.toHaveBeenCalled()
})

it("rejects imports by non-dealers", async () => {
  dealerForRequest.mockResolvedValue(null)
  expect((await POST(request("https://poker.example"))).status).toBe(403)
})

it("imports selected board tickets in board order and skips existing keys", async () => {
  const cloudId = "3a9bc3e2-25a4-4c03-9ca4-d3a6a6599598"
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  loadGrant.mockResolvedValue({
    userId: "u",
    sessionId: "s",
    slug: "room",
    tableId,
    accessToken: "token",
    expiresAt: Date.now() + 60000,
  })
  mocks.listAccessibleResources.mockResolvedValue([
    { id: cloudId, url: "https://team.atlassian.net" },
  ])
  mocks.listBoardIssues.mockResolvedValue([
    { key: "PA-1", fields: { summary: "First", issuetype: { name: "Task" } } },
    { key: "PA-2", fields: { summary: "Second", issuetype: { name: "Bug" } } },
    {
      key: "PA-5",
      fields: {
        summary: "Sub",
        issuetype: { name: "Dev subtask", subtask: true },
      },
    },
  ])
  mocks.rows = [
    [{ dealerId: "u", status: "open" }],
    [{ jiraKey: "PA-1" }],
    [{ value: 3 }],
  ]
  mocks.insert.mockResolvedValue(undefined)
  const result = await POST(
    new NextRequest("https://poker.example/api/jira/import", {
      method: "POST",
      headers: {
        origin: "https://poker.example",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        slug: "room",
        tableId,
        cloudId,
        boardId: 1,
        source: "board",
        keys: ["PA-2", "PA-1"],
      }),
    }),
  )
  expect(result.status).toBe(200)
  expect(await result.json()).toEqual({ imported: 1, skipped: 1, removed: 0 })
  expect(mocks.insert).toHaveBeenCalledWith([
    expect.objectContaining({
      tableId,
      jiraKey: "PA-2",
      title: "Second",
      order: 4,
      url: "https://team.atlassian.net/browse/PA-2",
    }),
  ])
})

it("refuses to import a subtask on its own", async () => {
  const cloudId = "3a9bc3e2-25a4-4c03-9ca4-d3a6a6599598"
  mocks.insert.mockClear()
  const result = await POST(
    new NextRequest("https://poker.example/api/jira/import", {
      method: "POST",
      headers: {
        origin: "https://poker.example",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        slug: "room",
        tableId,
        cloudId,
        boardId: 1,
        source: "board",
        keys: ["PA-5"],
      }),
    }),
  )
  expect(result.status).toBe(409)
  expect(mocks.insert).not.toHaveBeenCalled()
})

const cloudId = "3a9bc3e2-25a4-4c03-9ca4-d3a6a6599598"

function importRequest(extra: Record<string, unknown>) {
  return new NextRequest("https://poker.example/api/jira/import", {
    method: "POST",
    headers: {
      origin: "https://poker.example",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      slug: "room",
      tableId,
      cloudId,
      boardId: 1,
      source: "board",
      ...extra,
    }),
  })
}

function arrange() {
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  loadGrant.mockResolvedValue({
    userId: "u",
    sessionId: "s",
    slug: "room",
    tableId,
    accessToken: "token",
    expiresAt: Date.now() + 60000,
  })
  mocks.listAccessibleResources.mockResolvedValue([
    { id: cloudId, url: "https://team.atlassian.net" },
  ])
  mocks.listBoardIssues.mockResolvedValue([
    { key: "PA-1", fields: { summary: "First", issuetype: { name: "Task" } } },
    { key: "PA-2", fields: { summary: "Second", issuetype: { name: "Task" } } },
    { key: "PA-3", fields: { summary: "Third", issuetype: { name: "Task" } } },
  ])
}

beforeEach(() => {
  mocks.insert.mockReset().mockResolvedValue(undefined)
  mocks.deleteWhere.mockReset().mockResolvedValue([])
  mocks.rows = []
})

it("rejects an empty selection", async () => {
  arrange()
  const result = await POST(importRequest({ keys: [] }))
  expect(result.status).toBe(400)
  expect(mocks.insert).not.toHaveBeenCalled()
  expect(mocks.deleteWhere).not.toHaveBeenCalled()
})

it("rejects an unknown mode", async () => {
  arrange()
  const result = await POST(importRequest({ keys: ["PA-1"], mode: "wipe" }))
  expect(result.status).toBe(400)
})

it("replaces not-yet-finalised tickets and renumbers the new batch from 1", async () => {
  arrange()
  mocks.deleteWhere.mockResolvedValue(
    Array.from({ length: 48 }, (_, i) => ({ id: `t${i}` })),
  )
  mocks.rows = [[{ dealerId: "u", status: "open" }], [], [{ value: 0 }]]
  const result = await POST(
    importRequest({ keys: ["PA-2", "PA-1", "PA-3"], mode: "replace" }),
  )
  expect(await result.json()).toEqual({
    imported: 3,
    skipped: 0,
    removed: 48,
  })
  expect(refund).toHaveBeenCalledTimes(1)
  expect(mocks.insert).toHaveBeenCalledWith([
    expect.objectContaining({ jiraKey: "PA-1", order: 1 }),
    expect.objectContaining({ jiraKey: "PA-2", order: 2 }),
    expect.objectContaining({ jiraKey: "PA-3", order: 3 }),
  ])
})

it("only deletes tickets without a finalise row and keeps them in order", async () => {
  arrange()
  mocks.rows = [
    [{ dealerId: "u", status: "open" }],
    [{ jiraKey: "PA-1" }],
    [{ value: 2 }],
  ]
  const result = await POST(
    importRequest({ keys: ["PA-1", "PA-2"], mode: "replace" }),
  )
  expect(await result.json()).toEqual({ imported: 1, skipped: 1, removed: 0 })
  const { sql: text } = new PgDialect().sqlToQuery(
    mocks.deleteWhere.mock.calls[0][0],
  )
  expect(text).toContain("not in (select")
  expect(text).toContain('"ticket_finalise"."ticket_id"')
  expect(mocks.insert).toHaveBeenCalledWith([
    expect.objectContaining({ jiraKey: "PA-2", order: 3 }),
  ])
})

it("never deletes in add mode, and add is the default", async () => {
  arrange()
  mocks.rows = [
    [{ dealerId: "u", status: "open" }],
    [{ jiraKey: "PA-1" }],
    [{ value: 5 }],
  ]
  const result = await POST(importRequest({ keys: ["PA-1", "PA-2"] }))
  expect(await result.json()).toEqual({ imported: 1, skipped: 1, removed: 0 })
  expect(mocks.deleteWhere).not.toHaveBeenCalled()
  expect(mocks.insert).toHaveBeenCalledWith([
    expect.objectContaining({ jiraKey: "PA-2", order: 6 }),
  ])
})

it("refuses a replace when the table is not open or the dealer changed", async () => {
  arrange()
  mocks.rows = [[{ dealerId: "someone-else", status: "open" }]]
  const result = await POST(importRequest({ keys: ["PA-1"], mode: "replace" }))
  expect(result.status).toBe(403)
  expect(mocks.deleteWhere).not.toHaveBeenCalled()
})
