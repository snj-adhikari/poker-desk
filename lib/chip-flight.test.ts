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

import {
  potOwners,
  recolourOwners,
  splitPortions,
  votingOwners,
} from "./chip-flight"

it("shows one pot chip per voter, stable whatever order votes arrived", () => {
  expect(votingOwners({ b: "3", a: "5", c: "?" })).toEqual(["a", "b"])
  expect(votingOwners({})).toEqual([])
})

it("splits pot chips into whole portions per recipient that add up", () => {
  const plan = [
    { userId: "a", count: 3 },
    { userId: "b", count: 3 },
  ]
  expect(splitPortions(4, plan)).toEqual([
    { userId: "a", count: 2 },
    { userId: "b", count: 2 },
  ])
  const odd = splitPortions(5, plan)
  expect(odd.reduce((sum, p) => sum + p.count, 0)).toBe(5)
  expect(splitPortions(3, [{ userId: "a", count: 6 }])).toEqual([
    { userId: "a", count: 3 },
  ])
  expect(splitPortions(0, plan)).toEqual([])
  expect(splitPortions(3, [])).toEqual([])
})

it("recolours the whole pot to a sole winner and splits it between several", () => {
  expect(recolourOwners(3, [{ userId: "w", count: 6 }])).toEqual([
    "w",
    "w",
    "w",
  ])
  expect(
    recolourOwners(4, [
      { userId: "a", count: 3 },
      { userId: "b", count: 3 },
    ]),
  ).toEqual(["a", "a", "b", "b"])
})

it("returns every voter's own chip on a refund and recolours on a win", () => {
  const votes = { a: "3", b: "3", c: "3" }
  const refund = payoutPlan(computeChipResult(votes, {}), votes)
  expect(potOwners(votes, refund, false)).toEqual(["a", "b", "c"])
  const won = { a: "3", b: "5", c: "8" }
  const plan = payoutPlan(computeChipResult(won, {}), won)
  expect(potOwners(won, plan, true)).toEqual(["a", "b", "c"])
  const winner = plan[0].userId
  expect(potOwners(won, plan, false)).toEqual([winner, winner, winner])
})
