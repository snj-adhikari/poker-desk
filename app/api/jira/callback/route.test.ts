import { NextRequest } from "next/server"
import { expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
const dealerForRequest = vi.hoisted(() => vi.fn())
const exchangeCode = vi.hoisted(() => vi.fn())
const saveGrant = vi.hoisted(() => vi.fn())
const session = { user: { id: "u" }, session: { id: "s" } }
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: async () => session } },
}))
vi.mock("@/lib/jira/oauth", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/jira/oauth")>()
  return { ...original, exchangeCode }
})
vi.mock("@/lib/jira/store", () => ({ saveGrant }))
vi.mock("@/lib/jira/request", () => ({
  jiraConfig: () => ({
    clientId: "client",
    clientSecret: "secret",
    redirectUri: "https://poker.example/api/jira/callback",
    encryptionKey: Buffer.alloc(32, 7).toString("base64"),
  }),
  dealerForRequest,
  jiraCookieOptions: { httpOnly: true, sameSite: "lax", path: "/api/jira" },
  jiraStateCookie: "jira_oauth_state",
}))
import { sealGrant } from "@/lib/jira/grant"
import { GET } from "./route"

const tableId = "1324a887-45db-4bf4-8e99-ef0ff456d421"
const key = Buffer.alloc(32, 7).toString("base64")
const nonce = "x".repeat(43)

it("rejects a callback whose state does not match the initiating browser", async () => {
  const response = await GET(
    new NextRequest(
      `https://poker.example/api/jira/callback?state=${tableId}.${nonce}&code=abc`,
    ),
  )
  expect(response.status).toBe(400)
  expect(exchangeCode).not.toHaveBeenCalled()
})

it("redirects with error and reason when the dealer check fails", async () => {
  const stateCookie = sealGrant(
    {
      userId: "u",
      sessionId: "s",
      slug: "room",
      tableId,
      accessToken: nonce,
      expiresAt: Date.now() + 60000,
    },
    key,
    "state",
  )
  dealerForRequest.mockResolvedValue(null)
  const response = await GET(
    new NextRequest(
      `https://poker.example/api/jira/callback?state=${tableId}.${nonce}&code=abc`,
      { headers: { cookie: `jira_oauth_state=${stateCookie}` } },
    ),
  )
  expect(response.status).toBe(303)
  const location = new URL(response.headers.get("location")!)
  expect(location.searchParams.get("jira")).toBe("error")
  expect(location.searchParams.get("reason")).toBe("dealer")
  expect(saveGrant).not.toHaveBeenCalled()
})

it("redirects with error and reason=token when token exchange fails", async () => {
  const stateCookie = sealGrant(
    {
      userId: "u",
      sessionId: "s",
      slug: "room",
      tableId,
      accessToken: nonce,
      expiresAt: Date.now() + 60000,
    },
    key,
    "state",
  )
  dealerForRequest.mockResolvedValue({ session })
  exchangeCode.mockRejectedValue(new Error("Jira connection failed"))
  const response = await GET(
    new NextRequest(
      `https://poker.example/api/jira/callback?state=${tableId}.${nonce}&code=abc`,
      { headers: { cookie: `jira_oauth_state=${stateCookie}` } },
    ),
  )
  expect(response.status).toBe(303)
  const location = new URL(response.headers.get("location")!)
  expect(location.searchParams.get("jira")).toBe("error")
  expect(location.searchParams.get("reason")).toBe("token")
  expect(location.searchParams.get("detail")).toBeNull()
})

it("includes detail=invalid_client in the redirect when Atlassian returns that code", async () => {
  const { JiraTokenError } = await import("@/lib/jira/oauth")
  const stateCookie = sealGrant(
    {
      userId: "u",
      sessionId: "s",
      slug: "room",
      tableId,
      accessToken: nonce,
      expiresAt: Date.now() + 60000,
    },
    key,
    "state",
  )
  dealerForRequest.mockResolvedValue({ session })
  exchangeCode.mockRejectedValue(new JiraTokenError("invalid_client"))
  const response = await GET(
    new NextRequest(
      `https://poker.example/api/jira/callback?state=${tableId}.${nonce}&code=abc`,
      { headers: { cookie: `jira_oauth_state=${stateCookie}` } },
    ),
  )
  expect(response.status).toBe(303)
  const location = new URL(response.headers.get("location")!)
  expect(location.searchParams.get("reason")).toBe("token")
  expect(location.searchParams.get("detail")).toBe("invalid_client")
})

it("saves the grant to the DB and redirects with jira=connected", async () => {
  const stateCookie = sealGrant(
    {
      userId: "u",
      sessionId: "s",
      slug: "room",
      tableId,
      accessToken: nonce,
      expiresAt: Date.now() + 60000,
    },
    key,
    "state",
  )
  dealerForRequest.mockResolvedValue({ session })
  exchangeCode.mockResolvedValue({
    accessToken: "private-token",
    expiresIn: 3600,
  })
  saveGrant.mockResolvedValue(undefined)
  const response = await GET(
    new NextRequest(
      `https://poker.example/api/jira/callback?state=${tableId}.${nonce}&code=abc`,
      { headers: { cookie: `jira_oauth_state=${stateCookie}` } },
    ),
  )
  expect(response.status).toBe(303)
  expect(response.headers.get("location")).toBe(
    `https://poker.example/s/room/t/${tableId}?jira=connected`,
  )
  expect(saveGrant).toHaveBeenCalledWith(
    expect.objectContaining({
      accessToken: "private-token",
      sessionId: "s",
      tableId,
    }),
    key,
  )
  expect(response.cookies.get("jira_access")).toBeUndefined()
})

it("accepts long tokens that previously exceeded the 2048-char cap", async () => {
  const longToken = "a".repeat(3000)
  const stateCookie = sealGrant(
    {
      userId: "u",
      sessionId: "s",
      slug: "room",
      tableId,
      accessToken: nonce,
      expiresAt: Date.now() + 60000,
    },
    key,
    "state",
  )
  dealerForRequest.mockResolvedValue({ session })
  exchangeCode.mockResolvedValue({ accessToken: longToken, expiresIn: 3600 })
  saveGrant.mockResolvedValue(undefined)
  const response = await GET(
    new NextRequest(
      `https://poker.example/api/jira/callback?state=${tableId}.${nonce}&code=abc`,
      { headers: { cookie: `jira_oauth_state=${stateCookie}` } },
    ),
  )
  expect(response.status).toBe(303)
  expect(response.headers.get("location")).toContain("jira=connected")
})
