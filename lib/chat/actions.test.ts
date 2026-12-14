import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "share-token" }) }),
}))
const mocks = vi.hoisted(() => ({
  canJoin: vi.fn(),
  publish: vi.fn(),
  sender: vi.fn(),
}))
vi.mock("@/lib/session", () => ({
  requireTableUser: async () => ({ id: "u1" }),
}))
vi.mock("@/lib/tables/access", () => ({
  shareCookieName: () => "share",
  canJoinTable: mocks.canJoin,
}))
vi.mock("@/lib/realtime/server", () => ({ publishChat: mocks.publish }))
vi.mock("@/lib/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({ where: () => ({ limit: mocks.sender }) }),
    }),
  },
}))

import { sendChatMessage } from "./actions"
import { chatLimiter } from "./rate-limit"

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(Date.now() + 60_000)
  vi.clearAllMocks()
  mocks.canJoin.mockResolvedValue({ table: { id: "table-1" } })
  mocks.publish.mockResolvedValue(true)
  mocks.sender.mockResolvedValue([
    { name: "Ana", seed: "ana-seed", style: "thumbs" },
  ])
  void chatLimiter
})

describe("sendChatMessage", () => {
  it("publishes a trimmed, 500-character message with the sender's identity", async () => {
    expect(
      await sendChatMessage("room", "table-1", `  ${"a".repeat(700)}  `),
    ).toEqual({})
    const [tableId, message] = mocks.publish.mock.calls[0]
    expect(tableId).toBe("table-1")
    expect(message).toMatchObject({
      kind: "user",
      userId: "u1",
      name: "Ana",
      seed: "ana-seed",
      style: "thumbs",
    })
    expect(message.body).toHaveLength(500)
  })

  it("refuses people who are not at the table without publishing", async () => {
    mocks.canJoin.mockResolvedValue(null)
    expect(await sendChatMessage("room", "table-1", "hi")).toEqual({
      error: "You cannot see this table",
    })
    expect(mocks.publish).not.toHaveBeenCalled()
  })

  it("refuses empty messages", async () => {
    expect((await sendChatMessage("room", "table-1", "   ")).error).toBeTruthy()
    expect(mocks.canJoin).not.toHaveBeenCalled()
  })

  it("allows one message per second per user", async () => {
    expect(await sendChatMessage("room", "table-1", "one")).toEqual({})
    expect((await sendChatMessage("room", "table-1", "two")).error).toMatch(
      /slow down/i,
    )
    expect(mocks.publish).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1000)
    expect(await sendChatMessage("room", "table-1", "three")).toEqual({})
  })

  it("reports when realtime cannot publish", async () => {
    mocks.publish.mockResolvedValue(false)
    expect((await sendChatMessage("room", "table-1", "hi")).error).toMatch(
      /unavailable/i,
    )
  })
})
