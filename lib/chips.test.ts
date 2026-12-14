import { describe, expect, it } from "vitest"
import {
  chipDenominations,
  computeChipResult,
  profileDeltas,
  type ParticipantRole,
} from "./chips"

describe("computeChipResult", () => {
  it("single winner takes the full pot", () => {
    const r = computeChipResult({ a: "5", b: "3", c: "8" }, {})
    expect(r.refunded).toBe(false)
    expect(r.pot).toBe(6)
    expect(r.winners).toHaveLength(1)
    expect(r.winners[0].userId).toBe("a")
    expect(r.winners[0].amount).toBe(6)
    expect(r.dealerTopUp).toBe(0)
  })

  it("tie: two equally close players split the pot evenly", () => {
    const r = computeChipResult({ a: "5", b: "5", c: "1" }, {})
    expect(r.refunded).toBe(false)
    expect(r.pot).toBe(6)
    expect(r.winners).toHaveLength(2)
    expect(r.winners.map((w) => w.userId).sort()).toEqual(["a", "b"])
    expect(r.winners[0].amount).toBe(3)
    expect(r.dealerTopUp).toBe(0)
  })

  it("dealer top-up when pot does not divide evenly among winners", () => {
    const r = computeChipResult({ a: "5", b: "5", c: "1" }, {}, 1)
    expect(r.pot).toBe(3)
    expect(r.winners).toHaveLength(2)
    expect(r.winners[0].amount).toBe(2)
    expect(r.dealerTopUp).toBe(1)
  })

  it("all-equal rule: all voters identical → refund", () => {
    const r = computeChipResult({ a: "5", b: "5", c: "5" }, {})
    expect(r.refunded).toBe(true)
    expect(r.pot).toBe(6)
    expect(r.winners).toHaveLength(0)
    expect(r.dealerTopUp).toBe(0)
  })

  it("all-equal rule: all voters tied for min distance within their group → refund", () => {
    const roles: Record<string, ParticipantRole> = { a: "dev", b: "dev" }
    const r = computeChipResult({ a: "3", b: "7" }, roles)
    expect(r.refunded).toBe(true)
    expect(r.winners).toHaveLength(0)
  })

  it("no-role players use overall average", () => {
    const roles: Record<string, ParticipantRole> = { a: "dev" }
    const r = computeChipResult({ a: "5", b: "3", c: "7" }, roles)
    expect(r.refunded).toBe(false)
    expect(r.winners).toHaveLength(1)
    expect(r.winners[0].userId).toBe("a")
  })

  it("skip/coffee/? cards are excluded from chip computation", () => {
    const r = computeChipResult({ a: "?", b: "coffee", c: "5" }, {})
    expect(r.refunded).toBe(true)
    expect(r.pot).toBe(2)
  })

  it("per-role group averages: QA vs QA, Dev vs Dev independently", () => {
    const roles: Record<string, ParticipantRole> = {
      a: "dev",
      b: "dev",
      c: "qa",
      d: "qa",
    }
    const r = computeChipResult({ a: "2", b: "8", c: "4", d: "6" }, roles)
    expect(r.refunded).toBe(false)
    expect(r.winners.map((w) => w.userId).sort()).toEqual(["c", "d"])
    expect(r.winners[0].amount).toBe(4)
    expect(r.dealerTopUp).toBe(0)
  })

  it("no numeric votes → refund with zero pot", () => {
    const r = computeChipResult({ a: "?", b: "coffee" }, {})
    expect(r.refunded).toBe(true)
    expect(r.pot).toBe(0)
  })

  it("distance and groupAvg exposed on winners", () => {
    const r = computeChipResult({ a: "5", b: "3", c: "10" }, {})
    expect(r.winners[0].distance).toBeCloseTo(1, 5)
    expect(r.winners[0].groupAvg).toBeCloseTo(6, 5)
  })
})

describe("profileDeltas", () => {
  const ledger = [
    { userId: "logged", blind: 2, winnings: 6 },
    { userId: "guest", blind: 2, winnings: 0 },
  ]

  it("logged-in winner accrues positive net and isWinner", () => {
    const deltas = profileDeltas(
      ledger,
      new Set(["logged"]),
      new Set(["logged"]),
    )
    expect(deltas).toHaveLength(1)
    expect(deltas[0]).toEqual({ userId: "logged", netDelta: 4, isWinner: true })
  })

  it("anonymous guest is excluded even if in ledger", () => {
    const deltas = profileDeltas(ledger, new Set(["logged"]), new Set())
    expect(deltas.find((d) => d.userId === "guest")).toBeUndefined()
  })

  it("repeat call with same ledger returns identical result (action idempotency guard prevents double-apply)", () => {
    const run = () =>
      profileDeltas(ledger, new Set(["logged"]), new Set(["logged"]))
    expect(run()).toEqual(run())
  })
})

describe("chipDenominations", () => {
  it("breaks 1000 into denominations", () => {
    const d = chipDenominations(1000)
    expect(d.find((x) => x.denom === 100)?.count).toBe(10)
    expect(d.find((x) => x.denom === 25)).toBeUndefined()
  })

  it("breaks 137 correctly", () => {
    const d = chipDenominations(137)
    expect(d).toEqual([
      { denom: 100, count: 1 },
      { denom: 25, count: 1 },
      { denom: 5, count: 2 },
      { denom: 1, count: 2 },
    ])
  })

  it("handles zero balance", () => {
    expect(chipDenominations(0)).toEqual([])
  })

  it("handles negative balance gracefully", () => {
    expect(chipDenominations(-5)).toEqual([])
  })

  it("stacks breakdown for single chip", () => {
    expect(chipDenominations(1)).toEqual([{ denom: 1, count: 1 }])
    expect(chipDenominations(5)).toEqual([{ denom: 5, count: 1 }])
  })
})
