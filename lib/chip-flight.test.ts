import { afterEach, expect, it, vi } from "vitest"
import {
  blindVoters,
  centreOf,
  flightOffset,
  newVoters,
  payoutPlan,
  potOf,
  prefersReducedMotion,
  toLocal,
} from "./chip-flight"
import { computeChipResult } from "./chips"

afterEach(() => vi.unstubAllGlobals())

it("measures centres, offsets and root-local points", () => {
  const seat = { left: 100, top: 200, width: 40, height: 60 }
  const pot = { left: 300, top: 100, width: 20, height: 20 }
  expect(centreOf(seat)).toEqual({ x: 120, y: 230 })
  expect(flightOffset(seat, pot)).toEqual({ dx: 190, dy: -120 })
  const root = { left: 50, top: 80, width: 800, height: 600 }
  expect(toLocal({ x: 120, y: 230 }, root, { x: 16, y: 16 })).toEqual({
    x: 54,
    y: 134,
  })
})

it("counts only numeric votes as blinds in the pot", () => {
  const votes = { a: "3", b: "5", c: "?", d: "0" }
  expect(blindVoters(votes)).toEqual(["a", "b"])
  expect(potOf(votes)).toBe(4)
})

it("only reports voters added since the last render", () => {
  expect(newVoters(null, ["a"])).toEqual([])
  expect(newVoters(new Set(["a"]), ["a", "b"])).toEqual(["b"])
})

it("pays the pot to a lone winner", () => {
  const votes = { a: "3", b: "5", c: "8" }
  const result = computeChipResult(votes, {})
  expect(payoutPlan(result, votes)).toEqual([{ userId: "b", count: 6 }])
})

it("splits the pot among tied winners", () => {
  const votes = { a: "3", b: "3", c: "8", d: "13" }
  const result = computeChipResult(votes, {})
  const plan = payoutPlan(result, votes)
  expect(plan.length).toBe(result.winners.length)
  for (const { count } of plan) expect(count).toBeLessThanOrEqual(6)
})

it("refunds each voter their blind when every vote is equal", () => {
  const votes = { a: "5", b: "5", c: "?" }
  const result = computeChipResult(votes, {})
  expect(payoutPlan(result, votes)).toEqual([
    { userId: "a", count: 2 },
    { userId: "b", count: 2 },
  ])
})

it("plans nothing without a result or pot", () => {
  expect(payoutPlan(null, {})).toEqual([])
  expect(payoutPlan(computeChipResult({}, {}), {})).toEqual([])
})

it("reads prefers-reduced-motion", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }))
  expect(prefersReducedMotion()).toBe(true)
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  expect(prefersReducedMotion()).toBe(false)
})
