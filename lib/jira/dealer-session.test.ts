import { NextRequest } from "next/server"
import { expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const getSession = vi.hoisted(() => vi.fn())
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession } } }))
vi.mock("@/lib/tables/access", () => ({
  canJoinTable: async () => null,
  shareCookieName: () => "share",
}))

import { dealerForRequest } from "./request"

const request = () => new NextRequest("https://poker.example/api/jira/data")

it("reads the dealer session from the database, bypassing the cookie cache", async () => {
  getSession.mockResolvedValue({ user: { id: "dealer" } })
  await dealerForRequest(request(), "room", "table")
  expect(getSession.mock.calls[0][0].query).toEqual({
    disableCookieCache: true,
  })
})

it("rejects a revoked session even if its cached cookie is still valid", async () => {
  getSession.mockResolvedValue(null)
  expect(await dealerForRequest(request(), "room", "table")).toBeNull()
})
