import { beforeEach, expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}))
vi.mock("next/server", () => ({ after: vi.fn() }))
vi.mock("@/lib/realtime/server", () => ({ publishChanged: vi.fn() }))
vi.mock("@/lib/session", () => ({
  requireTableUser: async () => ({ id: "dealer" }),
  requireFreshTableUser: async () => ({ id: "dealer" }),
}))
vi.mock("@/lib/tables/access", () => ({
  shareCookieName: () => "share",
  canJoinTable: async () => ({
    table: { id: "table", dealerId: "dealer" },
    space: { unit: "hours", deck: ["1"] },
  }),
}))
const storage = vi.hoisted(() => ({
  results: [] as unknown[][],
  insert: vi.fn(),
}))
vi.mock("@/lib/db/client", () => ({
  db: {
    select: () => ({ from: () => ({ where: () => ({}) }) }),
    transaction: async (fn: (tx: unknown) => unknown) =>
      fn({
        select: () => {
          const result = storage.results.shift()
          const chain = {
            from: () => chain,
            where: () => chain,
            orderBy: () => chain,
            limit: () => Promise.resolve(result),
            for: () => Promise.resolve(result),
            then: (resolve: (value: unknown) => void) => resolve(result),
          }
          return chain
        },
        insert: () => ({ values: storage.insert }),
      }),
  },
}))
import { advanceTicket } from "./actions"

const current = "72e6d9d4-bffb-4cdf-b4de-095bf6950aad"
const next = "cbd81862-a29a-446a-83e3-e8570f9cb897"
const roundId = "c5b25772-7e66-4ec1-9e90-d90318fb5f45"
beforeEach(() => {
  storage.results = []
  storage.insert.mockReset()
  storage.insert.mockResolvedValue(undefined)
})

it("starts the next ticket exactly once for the current round", async () => {
  storage.results = [
    [],
    [{ id: roundId, ticketId: current }],
    [{ id: current }, { id: next }],
  ]
  expect(await advanceTicket("room", "table", roundId)).toEqual({})
  expect(storage.insert).toHaveBeenCalledWith(
    expect.objectContaining({ ticketId: next }),
  )
})

it("rejects stale requests instead of moving a different round", async () => {
  storage.results = [[], [{ id: crypto.randomUUID(), ticketId: next }]]
  expect(await advanceTicket("room", "table", roundId)).toEqual({
    error: "The round changed. Refresh and try again",
  })
  expect(storage.insert).not.toHaveBeenCalled()
})

it("does not wrap around at the last ticket", async () => {
  storage.results = [
    [],
    [{ id: roundId, ticketId: next }],
    [{ id: current }, { id: next }],
  ]
  expect(await advanceTicket("room", "table", roundId)).toEqual({
    error: "There are no more tickets",
  })
  expect(storage.insert).not.toHaveBeenCalled()
})
