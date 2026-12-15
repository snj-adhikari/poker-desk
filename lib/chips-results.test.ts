import { describe, expect, it } from "vitest"
import {
  computeBonuses,
  detectAgreement,
  findLowestVoter,
  BONUS_EXACT,
  BONUS_NEAR,
  BONUS_ARGUED_HIGH,
} from "./chips-results"

const deck = ["1", "2", "3", "5", "8", "13", "21", "?", "coffee"]

describe("computeBonuses", () => {
  it("gives BONUS_EXACT for exact match to final", () => {
    const result = computeBonuses({ a: "5" }, {}, "5", deck, 3)
    expect(result.find((r) => r.userId === "a")?.bonus).toBe(BONUS_EXACT)
  })

  it("gives BONUS_NEAR for a vote one deck step away", () => {
    const result = computeBonuses({ a: "3" }, {}, "5", deck, 4)
    expect(result.find((r) => r.userId === "a")?.bonus).toBe(BONUS_NEAR)
  })

  it("stacks BONUS_NEAR + BONUS_ARGUED_HIGH when argued above initial avg and final moved toward", () => {
    const result = computeBonuses({ a: "8" }, { a: "8" }, "5", deck, 3)
    const r = result.find((r) => r.userId === "a")
    expect(r?.bonus).toBe(BONUS_NEAR + BONUS_ARGUED_HIGH)
  })

  it("gives 0 for no match", () => {
    const result = computeBonuses({ a: "1" }, {}, "13", deck, 5)
    expect(result.find((r) => r.userId === "a")?.bonus ?? 0).toBe(0)
  })

  it("gives 0 for non-numeric card", () => {
    const result = computeBonuses({ a: "?" }, {}, "5", deck, 3)
    expect(result.find((r) => r.userId === "a")?.bonus ?? 0).toBe(0)
  })

  it("uses argued point instead of vote when player argued", () => {
    const result = computeBonuses({ a: "3" }, { a: "5" }, "5", deck, 3)
    const r = result.find((r) => r.userId === "a")
    expect(r?.bonus).toBe(BONUS_EXACT)
  })

  it("omits users with zero bonus from results", () => {
    const result = computeBonuses({ a: "1", b: "13" }, {}, "5", deck, 7)
    expect(result).toHaveLength(0)
  })
})

describe("detectAgreement", () => {
  it("agrees when all votes are equal", () => {
    const r = detectAgreement({ a: "5", b: "5", c: "5" }, 1, deck)
    expect(r.agreed).toBe(true)
    expect(r.above).toHaveLength(0)
    expect(r.below).toHaveLength(0)
  })

  it("agrees when votes are within 1 deck step", () => {
    const r = detectAgreement({ a: "5", b: "8" }, 1, deck)
    expect(r.agreed).toBe(true)
  })

  it("disagrees and populates above/below when spread > 1 step", () => {
    const r = detectAgreement({ a: "2", b: "13", c: "5" }, 1, deck)
    expect(r.agreed).toBe(false)
    expect(r.above).toContain("b")
    expect(r.below).toContain("a")
    expect(r.spread).toBeGreaterThan(0)
  })

  it("excludes non-numeric cards from agreement calculation", () => {
    const r = detectAgreement({ a: "5", b: "5", c: "?" }, 1, deck)
    expect(r.agreed).toBe(true)
  })

  it("returns agreed false and empty lists when no numeric votes", () => {
    const r = detectAgreement({ a: "?", b: "coffee" }, 1, deck)
    expect(r.agreed).toBe(false)
    expect(r.above).toHaveLength(0)
    expect(r.below).toHaveLength(0)
  })
})

describe("findLowestVoter", () => {
  it("returns the single lowest voter", () => {
    const r = findLowestVoter({ a: "2", b: "5", c: "8" })
    expect(r.skip).toBe(false)
    expect(r.lowestUserId).toBe("a")
  })

  it("returns skip true on a tie for lowest", () => {
    const r = findLowestVoter({ a: "2", b: "2", c: "8" })
    expect(r.skip).toBe(true)
    expect(r.lowestUserId).toBeNull()
  })

  it("returns skip true when no numeric votes", () => {
    const r = findLowestVoter({ a: "?", b: "coffee" })
    expect(r.skip).toBe(true)
    expect(r.lowestUserId).toBeNull()
  })

  it("ignores non-numeric cards when finding lowest", () => {
    const r = findLowestVoter({ a: "?", b: "3", c: "8" })
    expect(r.skip).toBe(false)
    expect(r.lowestUserId).toBe("b")
  })
})
