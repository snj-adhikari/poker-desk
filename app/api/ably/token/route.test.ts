// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  canJoinTable: vi.fn(),
  createTokenRequest: vi.fn(),
}))
vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }))
vi.mock("@/lib/tables/access", () => ({
  canJoinTable: mocks.canJoinTable,
  shareCookieName: () => "share",
}))
vi.mock("@/lib/realtime/server", () => ({
  ablyRest: () => ({ auth: { createTokenRequest: mocks.createTokenRequest } }),
}))

import { GET } from "./route"

beforeEach(() => {
  vi.resetAllMocks()
  mocks.getSession.mockResolvedValue({
    user: { id: "guest", isAnonymous: true },
  })
  mocks.createTokenRequest.mockResolvedValue({ token: "test" })
})

it("denies realtime when table access has been revoked", async () => {
  mocks.canJoinTable.mockResolvedValue(null)
  const response = await GET(
    new NextRequest("http://localhost/api/ably/token?slug=team&tableId=table"),
  )
  expect(response.status).toBe(404)
  expect(mocks.createTokenRequest).not.toHaveBeenCalled()
})

it("limits guest realtime tokens so they must reauthorise promptly", async () => {
  mocks.canJoinTable.mockResolvedValue({
    table: { id: "table" },
    isSpaceMember: false,
  })
  const response = await GET(
    new NextRequest("http://localhost/api/ably/token?slug=team&tableId=table"),
  )
  expect(response.status).toBe(200)
  expect(mocks.createTokenRequest).toHaveBeenCalledWith(
    expect.objectContaining({ clientId: "guest", ttl: 60_000 }),
  )
})
