import { PgDialect } from "drizzle-orm/pg-core"
import { beforeEach, expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
const refresh = vi.hoisted(() => vi.fn())
vi.mock("next/cache", () => ({ refresh }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}))
vi.mock("next/server", () => ({ after: vi.fn() }))
vi.mock("@/lib/realtime/server", () => ({ publishChanged: vi.fn() }))
const mocks = vi.hoisted(() => ({
  userId: "dealer",
  lock: vi.fn(),
  deleteWhere: vi.fn(),
  fail: false,
  refund: vi.fn(),
  cached: vi.fn(),
  fresh: vi.fn(),
}))
vi.mock("@/lib/session", () => ({
  requireTableUser: async () => {
    mocks.cached()
    return { id: mocks.userId }
  },
  requireFreshTableUser: async () => {
    mocks.fresh()
    return { id: mocks.userId }
  },
}))
vi.mock("@/lib/tables/refund", () => ({
  refundRemovedTickets: mocks.refund,
}))
vi.mock("@/lib/tables/access", () => ({
  shareCookieName: () => "share",
  canJoinTable: async () => ({
    table: { id: "table", dealerId: "dealer" },
    space: { unit: "hours", deck: ["1"] },
  }),
}))
vi.mock("@/lib/db/client", () => ({
  db: {
    transaction: async (fn: (tx: unknown) => unknown) => {
      if (mocks.fail) throw new Error("db down")
      return fn({
        select: () => ({
          from: () => ({
            where: () => ({ for: () => mocks.lock() }),
          }),
        }),
        delete: () => ({ where: mocks.deleteWhere }),
      })
    },
  },
}))
import { clearTickets } from "./actions"

beforeEach(() => {
  mocks.userId = "dealer"
  mocks.fail = false
  mocks.refund.mockReset().mockResolvedValue(undefined)
  mocks.lock.mockReset().mockResolvedValue([])
  mocks.deleteWhere.mockReset().mockResolvedValue(undefined)
  refresh.mockReset()
  mocks.cached.mockReset()
  mocks.fresh.mockReset()
})

it("checks the dealer against a fresh database session, not the cookie cache", async () => {
  await clearTickets("room", "table")
  expect(mocks.fresh).toHaveBeenCalledTimes(1)
  expect(mocks.cached).not.toHaveBeenCalled()
})

it("lets the dealer clear, deleting only tickets without a finalise row", async () => {
  expect(await clearTickets("room", "table")).toEqual({})
  expect(mocks.lock).toHaveBeenCalledTimes(1)
  expect(mocks.refund).toHaveBeenCalledTimes(1)
  const { sql: text, params } = new PgDialect().sqlToQuery(
    mocks.deleteWhere.mock.calls[0][0],
  )
  expect(text).toContain('"ticket"."table_id" = $1')
  expect(text).toContain("not in (select")
  expect(text).toContain('"ticket_finalise"."ticket_id"')
  expect(params).toEqual(["table"])
  expect(refresh).toHaveBeenCalled()
})

it("rejects a non-dealer without touching the database", async () => {
  mocks.userId = "player"
  expect(await clearTickets("room", "table")).toEqual({
    error: "Only the dealer can do that",
  })
  expect(mocks.lock).not.toHaveBeenCalled()
  expect(mocks.deleteWhere).not.toHaveBeenCalled()
})

it("returns a generic error when the transaction fails", async () => {
  mocks.fail = true
  expect(await clearTickets("room", "table")).toEqual({
    error: "Could not clear tickets. Try again",
  })
  expect(refresh).not.toHaveBeenCalled()
})
