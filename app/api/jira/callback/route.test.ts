import { NextRequest } from "next/server"
import { expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
const dealerForRequest = vi.hoisted(() => vi.fn())
const exchangeCode = vi.hoisted(() => vi.fn())
const session = { user: { id: "u" }, session: { id: "s" } }
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: async () => session } },
}))
vi.mock("@/lib/jira/oauth", () => ({ exchangeCode }))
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
  jiraGrantCookie: "jira_access",
}))
import { sealGrant, openGrant } from "@/lib/jira/grant"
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

it("returns the dealer to the table with an encrypted, session-bound grant", async () => {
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
  const response = await GET(
    new NextRequest(
      `https://poker.example/api/jira/callback?state=${tableId}.${nonce}&code=abc`,
      {
        headers: { cookie: `jira_oauth_state=${stateCookie}` },
      },
    ),
  )
  expect(response.status).toBe(303)
  expect(response.headers.get("location")).toBe(
    `https://poker.example/s/room/t/${tableId}?jira=connected`,
  )
  const cookie = response.cookies.get("jira_access")?.value
  expect(cookie).toBeTruthy()
  expect(cookie).not.toContain("private-token")
  expect(openGrant(cookie!, key, "s", tableId, Date.now())?.accessToken).toBe(
    "private-token",
  )
})
