import { describe, expect, it } from "vitest"
import { displayNameSchema, needsDisplayName } from "./name"

describe("displayNameSchema", () => {
  it("trims and accepts 2 to 40 characters", () => {
    expect(displayNameSchema.parse("  Ada ")).toBe("Ada")
    expect(displayNameSchema.safeParse("a".repeat(40)).success).toBe(true)
  })

  it("rejects short, long and blank names", () => {
    for (const bad of ["", " ", "A", " A ", "a".repeat(41)])
      expect(displayNameSchema.safeParse(bad).success).toBe(false)
  })
})

describe("needsDisplayName", () => {
  it("asks visitors without a session and guests", () => {
    expect(needsDisplayName(null)).toBe(true)
    expect(needsDisplayName(undefined)).toBe(true)
    expect(needsDisplayName({ isAnonymous: true })).toBe(true)
  })

  it("never asks a signed-in user", () => {
    expect(needsDisplayName({ isAnonymous: false })).toBe(false)
    expect(needsDisplayName({})).toBe(false)
  })
})
