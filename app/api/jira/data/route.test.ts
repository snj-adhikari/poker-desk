import { NextRequest } from "next/server"
import { expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
const dealerForRequest = vi.hoisted(() => vi.fn())
const listAccessibleResources = vi.hoisted(() => vi.fn())
const listBoards = vi.hoisted(() => vi.fn())
const listBoardIssues = vi.hoisted(() => vi.fn())
vi.mock("@/lib/jira/client", () => ({
  createJiraReadClient: () => ({
    listAccessibleResources,
    listBoards,
    listBoardIssues,
  }),
}))
vi.mock("@/lib/jira/request", () => ({
  jiraConfig: () => ({
    clientId: "client",
    clientSecret: "secret",
    redirectUri: "https://poker.example/api/jira/callback",
    encryptionKey: Buffer.alloc(32, 7).toString("base64"),
  }),
  dealerForRequest,
  jiraGrantCookie: "jira_access",
}))
import { sealGrant } from "@/lib/jira/grant"
import { GET } from "./route"

const tableId = "1324a887-45db-4bf4-8e99-ef0ff456d421"
const cloudId = "3a9bc3e2-25a4-4c03-9ca4-d3a6a6599598"
const cookie = sealGrant(
  {
    userId: "u",
    sessionId: "s",
    slug: "room",
    tableId,
    accessToken: "token",
    expiresAt: Date.now() + 60000,
  },
  Buffer.alloc(32, 7).toString("base64"),
)

it("refuses Jira data when the requester is not the dealer", async () => {
  dealerForRequest.mockResolvedValueOnce(null)
  const result = await GET(
    new NextRequest(
      `https://poker.example/api/jira/data?slug=room&tableId=${tableId}&kind=sites`,
      { headers: { cookie: `jira_access=${cookie}` } },
    ),
  )
  expect(result.status).toBe(403)
})

it("loads all tickets for the selected accessible board", async () => {
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  listAccessibleResources.mockResolvedValue([
    {
      id: cloudId,
      name: "Team",
      url: "https://team.atlassian.net",
      scopes: [],
    },
  ])
  listBoardIssues.mockResolvedValue([
    { key: "PA-1", fields: { summary: "First" } },
  ])
  const result = await GET(
    new NextRequest(
      `https://poker.example/api/jira/data?slug=room&tableId=${tableId}&kind=issues&cloudId=${cloudId}&boardId=1&source=board`,
      { headers: { cookie: `jira_access=${cookie}` } },
    ),
  )
  expect(result.status).toBe(200)
  expect(await result.json()).toEqual([{ key: "PA-1", title: "First" }])
  expect(listBoardIssues).toHaveBeenCalledWith(cloudId, 1)
})

it("only lists boards for a site in the dealer's accessible resources", async () => {
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  listAccessibleResources.mockResolvedValue([
    {
      id: cloudId,
      name: "Team",
      url: "https://team.atlassian.net",
      scopes: [],
    },
  ])
  const result = await GET(
    new NextRequest(
      `https://poker.example/api/jira/data?slug=room&tableId=${tableId}&kind=boards&cloudId=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`,
      { headers: { cookie: `jira_access=${cookie}` } },
    ),
  )
  expect(result.status).toBe(403)
  expect(listBoards).not.toHaveBeenCalled()
})
