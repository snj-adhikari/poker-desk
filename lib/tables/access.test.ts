import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  getTable: vi.fn(),
  limit: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("@/lib/spaces/queries", () => ({ getTable: mocks.getTable }))
vi.mock("@/lib/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({
        innerJoin: () => ({ where: () => ({ limit: mocks.limit }) }),
      }),
    }),
  },
}))

import { hashToken } from "@/lib/invites/token"
import { canJoinTable, findSharedTable } from "./access"

describe("table authorisation", () => {
  const token = "a".repeat(43)
  const found = {
    space: { slug: "team" },
    table: {
      id: "table",
      status: "open",
      visibility: "public",
      shareTokenHash: hashToken(token),
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getTable.mockResolvedValue(null)
    mocks.limit.mockResolvedValue([found])
  })

  it("allows authorised space members without a share token", async () => {
    mocks.getTable.mockResolvedValue(found)
    expect(await canJoinTable("team", "table", { id: "member" })).toEqual({
      ...found,
      isSpaceMember: true,
    })
    expect(mocks.limit).not.toHaveBeenCalled()
  })

  it("does not treat an anonymous session as a space member", async () => {
    mocks.getTable.mockResolvedValue(found)
    expect(
      await canJoinTable("team", "table", { id: "guest", isAnonymous: true }),
    ).toBeNull()
    expect(mocks.getTable).not.toHaveBeenCalled()
  })

  it("allows an anonymous dealer to return without granting space membership", async () => {
    const owned = { ...found, table: { ...found.table, dealerId: "dealer" } }
    mocks.limit.mockResolvedValue([owned])
    expect(
      await canJoinTable("team", "table", { id: "dealer", isAnonymous: true }),
    ).toEqual({ ...owned, isSpaceMember: false })
    expect(
      await canJoinTable("team", "table", { id: "other", isAnonymous: true }),
    ).toBeNull()
    mocks.limit.mockResolvedValue([
      { ...owned, table: { ...owned.table, status: "closed" } },
    ])
    expect(
      await canJoinTable("team", "table", { id: "dealer", isAnonymous: true }),
    ).toBeNull()
  })

  it("allows a non-member only with the current public-table token", async () => {
    expect(
      await canJoinTable(
        "team",
        "table",
        { id: "guest", isAnonymous: true },
        token,
      ),
    ).toEqual({
      ...found,
      isSpaceMember: false,
    })
    expect(
      await canJoinTable(
        "team",
        "table",
        { id: "guest", isAnonymous: true },
        "b".repeat(43),
      ),
    ).toBeNull()
    mocks.limit.mockResolvedValue([
      { ...found, table: { ...found.table, visibility: "invite" } },
    ])
    expect(
      await canJoinTable(
        "team",
        "table",
        { id: "guest", isAnonymous: true },
        token,
      ),
    ).toBeNull()
    expect(await findSharedTable(token)).toBeNull()
  })
})
