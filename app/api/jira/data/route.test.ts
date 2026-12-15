import { NextRequest } from "next/server"
import { beforeEach, expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
const dealerForRequest = vi.hoisted(() => vi.fn())
const loadGrant = vi.hoisted(() => vi.fn())
const listAccessibleResources = vi.hoisted(() => vi.fn())
const listBoards = vi.hoisted(() => vi.fn())
const listBoardIssues = vi.hoisted(() => vi.fn())
const listBoardSprints = vi.hoisted(() => vi.fn())
const listSprintIssues = vi.hoisted(() => vi.fn())
vi.mock("@/lib/jira/client", () => ({
  createJiraReadClient: () => ({
    listAccessibleResources,
    listBoards,
    listBoardIssues,
    listBoardSprints,
    listSprintIssues,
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
}))
vi.mock("@/lib/jira/store", () => ({ loadGrant }))
import { GET } from "./route"
import { clearJiraCache } from "@/lib/jira/cache"
import {
  MC_TECH_GROOMING_EXPECTED,
  mcTechGrooming,
} from "@/lib/jira/mc-tech-grooming.fixture"

beforeEach(clearJiraCache)

const tableId = "1324a887-45db-4bf4-8e99-ef0ff456d421"
const cloudId = "3a9bc3e2-25a4-4c03-9ca4-d3a6a6599598"
const grant = {
  userId: "u",
  sessionId: "s",
  slug: "room",
  tableId,
  accessToken: "token",
  expiresAt: Date.now() + 60000,
}

it("refuses Jira data when the requester is not the dealer", async () => {
  dealerForRequest.mockResolvedValueOnce(null)
  const result = await GET(
    new NextRequest(
      `https://poker.example/api/jira/data?slug=room&tableId=${tableId}&kind=sites`,
    ),
  )
  expect(result.status).toBe(403)
})

it("loads all tickets for the selected accessible board", async () => {
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  loadGrant.mockResolvedValue(grant)
  listAccessibleResources.mockResolvedValue([
    {
      id: cloudId,
      name: "Team",
      url: "https://team.atlassian.net",
      scopes: [],
    },
  ])
  listBoardIssues.mockResolvedValue([
    {
      key: "PA-1",
      fields: {
        summary: "First",
        issuetype: { name: "Story" },
        subtasks: [
          { key: "PA-2", fields: { summary: "Dev", status: { name: "Done" } } },
        ],
      },
    },
    {
      key: "PA-2",
      fields: {
        summary: "Dev",
        issuetype: { name: "Dev subtask", subtask: true },
        parent: { key: "PA-1" },
      },
    },
    {
      key: "PA-3",
      fields: {
        summary: "Orphan",
        issuetype: { name: "QA subtask", subtask: true },
        parent: { key: "PA-9" },
      },
    },
    { key: "PA-4", fields: { summary: "Epic", issuetype: { name: "Epic" } } },
  ])
  const result = await GET(
    new NextRequest(
      `https://poker.example/api/jira/data?slug=room&tableId=${tableId}&kind=issues&cloudId=${cloudId}&boardId=1&source=board`,
    ),
  )
  expect(result.status).toBe(200)
  expect(await result.json()).toEqual([
    {
      key: "PA-1",
      title: "First",
      status: null,
      statusCategory: null,
      assignee: null,
      points: null,
      url: "https://team.atlassian.net/browse/PA-1",
      subtasks: [
        {
          key: "PA-2",
          title: "Dev",
          status: "Done",
          statusCategory: null,
          assignee: null,
          type: null,
          url: "https://team.atlassian.net/browse/PA-2",
        },
      ],
    },
  ])
  expect(listBoardIssues).toHaveBeenCalledWith(cloudId, 1)
})

it("only lists boards for a site in the dealer's accessible resources", async () => {
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  loadGrant.mockResolvedValue(grant)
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
    ),
  )
  expect(result.status).toBe(403)
  expect(listBoards).not.toHaveBeenCalled()
})

it("returns exactly the 6 open top-level cards of the MC Tech Grooming sprint", async () => {
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  loadGrant.mockResolvedValue(grant)
  listAccessibleResources.mockResolvedValue([
    {
      id: cloudId,
      name: "Team",
      url: "https://team.atlassian.net",
      scopes: [],
    },
  ])
  listBoardIssues.mockResolvedValue(mcTechGrooming)
  const result = await GET(
    new NextRequest(
      `https://poker.example/api/jira/data?slug=room&tableId=${tableId}&kind=issues&cloudId=${cloudId}&boardId=1&source=board`,
    ),
  )
  const cards = (await result.json()) as {
    key: string
    subtasks: { key: string; type: string }[]
  }[]
  expect(cards.map((c) => c.key)).toEqual(MC_TECH_GROOMING_EXPECTED)
  expect(cards.find((c) => c.key === "MC-2370")!.subtasks).toMatchObject([
    { key: "MC-2371", type: "Dev subtask" },
    { key: "MC-2372", type: "QA subtask" },
  ])
})

const site = {
  id: cloudId,
  name: "Team",
  url: "https://team.atlassian.net",
  scopes: [],
}
const dealer = (userId: string) => ({
  session: { user: { id: userId }, session: { id: "s" } },
})
const dataUrl = (query: string) =>
  `https://poker.example/api/jira/data?slug=room&tableId=${tableId}&${query}`

it("resolves the default board and sprint and loads its tickets in one request", async () => {
  dealerForRequest.mockResolvedValue(dealer("u"))
  loadGrant.mockResolvedValue(grant)
  listAccessibleResources.mockResolvedValue([site])
  listBoards.mockResolvedValue([
    { id: 1, name: "Other", type: "scrum" },
    { id: 2, name: " Marketplace Consumer Board ", type: "scrum" },
  ])
  listBoardSprints.mockResolvedValue([
    { id: 8, name: "MC TECH GROOMING", state: "active" },
  ])
  listSprintIssues.mockResolvedValue([
    { key: "PA-1", fields: { summary: "First", issuetype: { name: "Story" } } },
  ])
  const result = await GET(
    new NextRequest(
      dataUrl(
        `kind=defaults&cloudId=${cloudId}&boardName=marketplace consumer board&sprintName=mc tech grooming`,
      ),
    ),
  )
  const body = await result.json()
  expect(body).toMatchObject({ board: 2, sprint: 8 })
  expect(body.issues.map((i: { key: string }) => i.key)).toEqual(["PA-1"])
  expect(listSprintIssues).toHaveBeenCalledWith(cloudId, 2, 8)
})

it("stops at the board when the default sprint is missing", async () => {
  dealerForRequest.mockResolvedValue(dealer("u"))
  loadGrant.mockResolvedValue(grant)
  listAccessibleResources.mockResolvedValue([site])
  listBoards.mockResolvedValue([{ id: 2, name: "Board", type: "scrum" }])
  listBoardSprints.mockResolvedValue([])
  listSprintIssues.mockClear()
  const result = await GET(
    new NextRequest(
      dataUrl(
        `kind=defaults&cloudId=${cloudId}&boardName=board&sprintName=none`,
      ),
    ),
  )
  expect(await result.json()).toMatchObject({
    board: 2,
    sprint: null,
    issues: [],
  })
  expect(listSprintIssues).not.toHaveBeenCalled()
})

it("asks Jira for accessible sites once across dropdown changes and never shares them between users", async () => {
  dealerForRequest.mockResolvedValue(dealer("u"))
  loadGrant.mockResolvedValue(grant)
  listAccessibleResources.mockClear()
  listAccessibleResources.mockResolvedValue([site])
  listBoards.mockResolvedValue([])
  await GET(new NextRequest(dataUrl("kind=sites")))
  await GET(new NextRequest(dataUrl(`kind=boards&cloudId=${cloudId}`)))
  await GET(new NextRequest(dataUrl(`kind=boards&cloudId=${cloudId}`)))
  expect(listAccessibleResources).toHaveBeenCalledTimes(1)
  expect(listBoards).toHaveBeenCalledTimes(1)
  dealerForRequest.mockResolvedValue(dealer("other"))
  loadGrant.mockResolvedValue({ ...grant, userId: "other" })
  await GET(new NextRequest(dataUrl("kind=sites")))
  expect(listAccessibleResources).toHaveBeenCalledTimes(2)
})
