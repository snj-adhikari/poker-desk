import { NextRequest } from "next/server"
import { expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
const dealerForRequest = vi.hoisted(() => vi.fn())
const mocks = vi.hoisted(() => ({
  listAccessibleResources: vi.fn(),
  listBoardIssues: vi.fn(),
  insert: vi.fn(),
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
      }),
  },
}))
vi.mock("@/lib/realtime/server", () => ({ publishChanged: vi.fn() }))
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
  expect(await result.json()).toEqual({ imported: 1, skipped: 1 })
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
