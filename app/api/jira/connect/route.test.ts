import { NextRequest } from "next/server"
import { afterEach, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const dealerForRequest = vi.hoisted(() => vi.fn())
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

import { GET, POST } from "./route"

afterEach(() => dealerForRequest.mockReset())

function request(origin: string) {
  return new NextRequest("https://poker.example/api/jira/connect", {
    method: "POST",
    headers: { origin, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      slug: "room",
      tableId: "1324a887-45db-4bf4-8e99-ef0ff456d421",
    }),
  })
}

it("rejects cross-origin connection requests", async () => {
  const response = await POST(request("https://evil.example"))
  expect(response.status).toBe(403)
  expect(dealerForRequest).not.toHaveBeenCalled()
})

it("starts a separate read-only Jira consent for the dealer", async () => {
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  const response = await POST(request("https://poker.example"))
  expect(response.status).toBe(303)
  expect(new URL(response.headers.get("location")!).origin).toBe(
    "https://auth.atlassian.com",
  )
  expect(response.cookies.get("jira_oauth_state")?.value).toBeTruthy()
})

it("GET redirects non-dealer to table page with jira=error", async () => {
  dealerForRequest.mockResolvedValue(null)
  const response = await GET(
    new NextRequest(
      "https://poker.example/api/jira/connect?slug=room&tableId=1324a887-45db-4bf4-8e99-ef0ff456d421",
    ),
  )
  expect(response.status).toBe(303)
  const location = new URL(response.headers.get("location")!)
  expect(location.searchParams.get("jira")).toBe("error")
  expect(location.searchParams.get("reason")).toBe("dealer")
})

it("GET starts Atlassian consent for the dealer", async () => {
  dealerForRequest.mockResolvedValue({
    session: { user: { id: "u" }, session: { id: "s" } },
  })
  const response = await GET(
    new NextRequest(
      "https://poker.example/api/jira/connect?slug=room&tableId=1324a887-45db-4bf4-8e99-ef0ff456d421",
    ),
  )
  expect(response.status).toBe(303)
  expect(new URL(response.headers.get("location")!).origin).toBe(
    "https://auth.atlassian.com",
  )
  expect(response.cookies.get("jira_oauth_state")?.value).toBeTruthy()
})
