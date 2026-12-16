import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getSpaceBySlug: vi.fn(),
  update: vi.fn(),
  set: vi.fn(),
  where: vi.fn(),
  returning: vi.fn(),
  revalidatePath: vi.fn(),
}))
vi.mock("@/lib/session", () => ({
  requireUser: vi.fn(),
  requireFreshUser: mocks.requireUser,
}))
vi.mock("@/lib/spaces/queries", () => ({
  getSpaceBySlug: mocks.getSpaceBySlug,
}))
vi.mock("@/lib/db/client", () => ({ db: { update: mocks.update } }))
vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
  refresh: vi.fn(),
}))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))

import { PgDialect } from "drizzle-orm/pg-core"
import type { SQL } from "drizzle-orm"
import { renameSpace, renameTable } from "./actions"

const sqlOf = (condition: SQL) => {
  const { sql, params } = new PgDialect().sqlToQuery(condition)
  return `${sql} ${params.join(" ")}`
}

const form = (name: unknown) => {
  const data = new FormData()
  if (name !== undefined) data.set("name", String(name))
  return data
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.requireUser.mockResolvedValue({ id: "creator" })
  mocks.getSpaceBySlug.mockResolvedValue({ id: "s1", slug: "harbour" })
  mocks.update.mockReturnValue({ set: mocks.set })
  mocks.set.mockReturnValue({ where: mocks.where })
  mocks.where.mockReturnValue({ returning: mocks.returning })
  mocks.returning.mockResolvedValue([{ id: "row" }])
})

describe.each([
  ["renameSpace", (name: unknown) => renameSpace("harbour", {}, form(name))],
  [
    "renameTable",
    (name: unknown) => renameTable("harbour", "t1", {}, form(name)),
  ],
])("%s", (_label, rename) => {
  it("lets the creator rename and keeps the slug", async () => {
    expect(await rename("  New name  ")).toEqual({})
    expect(mocks.set).toHaveBeenCalledWith({ name: "New name" })
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/s/harbour", "layout")
  })

  it("returns a generic error when the user is not the creator", async () => {
    mocks.returning.mockResolvedValue([])
    expect(await rename("New name")).toEqual({ error: "You can't rename that" })
    expect(mocks.revalidatePath).not.toHaveBeenCalled()
  })

  it.each(["", "   ", "a", undefined])("rejects name %j", async (name) => {
    expect((await rename(name)).error).toBeTruthy()
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("rejects over-long names", async () => {
    expect((await rename("a".repeat(61))).error).toBeTruthy()
    expect(mocks.update).not.toHaveBeenCalled()
  })
})

it("scopes the space update to its creator", async () => {
  await renameSpace("harbour", {}, form("New name"))
  const condition = sqlOf(mocks.where.mock.calls[0][0])
  expect(condition).toContain("creator")
  expect(condition).toContain("harbour")
})

it("scopes the room update to its creator and space", async () => {
  await renameTable("harbour", "t1", {}, form("New name"))
  const condition = sqlOf(mocks.where.mock.calls[0][0])
  expect(condition).toContain("creator")
  expect(condition).toContain("t1")
  expect(condition).toContain("s1")
})

it("rejects rooms in spaces the user is not a member of", async () => {
  mocks.getSpaceBySlug.mockResolvedValue(null)
  expect(await renameTable("harbour", "t1", {}, form("New name"))).toEqual({
    error: "You can't rename that",
  })
  expect(mocks.update).not.toHaveBeenCalled()
})
