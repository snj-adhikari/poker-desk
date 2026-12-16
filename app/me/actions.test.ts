import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  update: vi.fn(),
  set: vi.fn(),
  where: vi.fn(),
  returning: vi.fn(),
  revalidate: vi.fn(),
  eq: vi.fn(),
}))
vi.mock("drizzle-orm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("drizzle-orm")>()
  return { ...actual, eq: mocks.eq.mockImplementation(actual.eq) }
})
vi.mock("@/lib/session", () => ({ getFreshSession: mocks.session }))
vi.mock("@/lib/db/client", () => ({ db: { update: mocks.update } }))
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }))

import { saveAvatar, saveDisplayName } from "./actions"
import { user } from "@/lib/db/schema"

beforeEach(() => {
  vi.clearAllMocks()
  mocks.update.mockReturnValue({ set: mocks.set })
  mocks.set.mockReturnValue({ where: mocks.where })
  mocks.where.mockReturnValue({ returning: mocks.returning })
  mocks.returning.mockResolvedValue([{ id: "signed-in" }])
})

describe("saveAvatar", () => {
  it("rejects anonymous and missing sessions", async () => {
    for (const session of [
      null,
      { user: { id: "guest", isAnonymous: true } },
    ]) {
      mocks.session.mockResolvedValue(session)
      expect(
        (await saveAvatar({ seed: "seed", style: "thumbs" })).error,
      ).toBeTruthy()
    }
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("rejects invalid input and saves only the current user's selection", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    expect(
      (await saveAvatar({ seed: "seed", style: "invalid" })).error,
    ).toBeTruthy()
    expect(mocks.update).not.toHaveBeenCalled()
    expect(await saveAvatar({ seed: "seed", style: "thumbs" })).toEqual({})
    expect(mocks.set).toHaveBeenCalledWith({
      avatarSeed: "seed",
      avatarStyle: "thumbs",
      avatarOptions: null,
    })
    expect(mocks.where).toHaveBeenCalledOnce()
    expect(mocks.eq).toHaveBeenCalledWith(user.id, "signed-in")
  })

  it("reports missing accounts and database failures", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    mocks.returning.mockResolvedValueOnce([])
    expect(
      (await saveAvatar({ seed: "seed", style: "thumbs" })).error,
    ).toBeTruthy()
    mocks.returning.mockRejectedValueOnce(new Error("offline"))
    expect(
      (await saveAvatar({ seed: "seed", style: "thumbs" })).error,
    ).toBeTruthy()
    expect(mocks.revalidate).not.toHaveBeenCalled()
  })
})

describe("saveDisplayName", () => {
  it("rejects unauthenticated and anonymous sessions", async () => {
    for (const session of [
      null,
      { user: { id: "guest", isAnonymous: true } },
    ]) {
      mocks.session.mockResolvedValue(session)
      expect((await saveDisplayName("Ada")).error).toBeTruthy()
    }
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("rejects non-string input", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    expect((await saveDisplayName(42)).error).toBeTruthy()
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("rejects empty string after trim", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    expect((await saveDisplayName("   ")).error).toMatch(/between 2 and 40/i)
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("rejects names longer than 40 characters", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    expect((await saveDisplayName("a".repeat(41))).error).toMatch(
      /between 2 and 40/i,
    )
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("saves a valid trimmed name", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    expect(await saveDisplayName("  Ada  ")).toEqual({})
    expect(mocks.set).toHaveBeenCalledWith({ name: "Ada" })
  })

  it("rejects a single character and returns the same generic error", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    expect((await saveDisplayName("A")).error).toMatch(/between 2 and 40/i)
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("only ever updates the signed-in user's row", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    await saveDisplayName({ id: "someone-else", name: "Mallory" })
    expect(mocks.update).not.toHaveBeenCalled()
    await saveDisplayName("Ada")
    expect(mocks.eq).toHaveBeenCalledWith(user.id, "signed-in")
  })

  it("accepts a name of exactly 40 characters", async () => {
    mocks.session.mockResolvedValue({
      user: { id: "signed-in", isAnonymous: false },
    })
    expect(await saveDisplayName("a".repeat(40))).toEqual({})
  })
})
