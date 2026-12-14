import { describe, expect, it } from "vitest"
import {
  canAgree,
  hideVotes,
  initialTable,
  summarise,
  summariseByRole,
  tableReducer,
  type TableAction,
} from "./table"

const deck = ["1", "2", "3", "5", "8", "13", "21", "34", "?", "coffee"]
const run = (...actions: TableAction[]) =>
  actions.reduce(tableReducer, initialTable(3))
const vote = (userId: string, value: string): TableAction => ({
  type: "vote",
  userId,
  value,
})

describe("tableReducer", () => {
  it("records and replaces votes while voting", () => {
    const s = run(vote("sam", "3"), vote("mia", "5"), vote("sam", "8"))
    expect(s.votes).toEqual({ sam: "8", mia: "5" })
  })

  it("does not reveal an empty round and locks votes after reveal", () => {
    expect(run({ type: "reveal" }).phase).toBe("voting")
    const s = run(vote("sam", "3"), { type: "reveal" }, vote("mia", "5"))
    expect(s.phase).toBe("revealed")
    expect(s.votes).toEqual({ sam: "3" })
  })

  it("re-vote starts a new round and keeps the previous votes", () => {
    const s = run(
      vote("sam", "1"),
      vote("mia", "13"),
      { type: "reveal" },
      { type: "argue" },
      { type: "revote" },
    )
    expect(s).toMatchObject({ phase: "voting", round: 2, votes: {} })
    expect(s.previous).toEqual({ sam: "1", mia: "13" })
  })

  it("accepts an estimate and deals the next ticket", () => {
    const s = run(
      vote("sam", "5"),
      { type: "reveal" },
      { type: "accept", value: "5" },
      { type: "next" },
    )
    expect(s).toMatchObject({
      ticketIndex: 1,
      round: 1,
      votes: {},
      phase: "voting",
    })
    expect(s.accepted).toEqual({ 0: "5" })
  })
})

describe("summarise", () => {
  it("finds consensus within one deck step and ignores ? and coffee", () => {
    const s = summarise({ a: "5", b: "8", c: "5", d: "?", e: "coffee" }, deck)
    expect(s).toMatchObject({
      consensus: true,
      median: 5,
      spread: 3,
      estimate: "5",
      high: [],
      low: [],
    })
    expect(s.mean).toBe(6)
  })

  it("flags conflict with high and low voters", () => {
    const s = summarise({ a: "2", b: "13", c: "5", d: "2" }, deck)
    expect(s.consensus).toBe(false)
    expect(s.high).toEqual(["b"])
    expect(s.low).toEqual(["a", "d"])
    expect(s.estimate).toBe("5")
  })

  it("has no consensus when nobody gave a number", () => {
    expect(summarise({ a: "?" }, deck)).toEqual({
      consensus: false,
      high: [],
      low: [],
    })
  })

  it("leaves no-value cards out of mean, median, spread and consensus", () => {
    const s = summarise({ a: "5", b: "8", c: "?", d: "coffee", e: "skip" }, [
      ...deck,
      "skip",
    ])
    expect(s).toMatchObject({ consensus: true, median: 6.5, spread: 3 })
    expect(s.mean).toBe(6.5)
    expect(summarise({ a: "skip", b: "coffee" }, deck).consensus).toBe(false)
  })

  it("summarises custom numbers alongside deck values", () => {
    expect(summarise({ a: "4.5", b: "5" }, deck)).toMatchObject({
      consensus: true,
      median: 4.75,
      spread: 0.5,
      estimate: "5",
    })
  })

  it("includes maxValue and minValue for the reveal display", () => {
    const s = summarise({ a: "2", b: "13", c: "5" }, deck)
    expect(s.maxValue).toBe("13")
    expect(s.minValue).toBe("2")
  })

  it("omits maxValue and minValue when no numeric votes", () => {
    const s = summarise({ a: "?" }, deck)
    expect(s.maxValue).toBeUndefined()
    expect(s.minValue).toBeUndefined()
  })
})

describe("hideVotes", () => {
  const votes = [
    { userId: "sam", value: "3", confidence: 2 },
    { userId: "mia", value: "8", confidence: null },
  ]

  it("hides other people's values while voting but keeps that they voted", () => {
    expect(hideVotes(votes, "voting", "sam")).toEqual([
      { userId: "sam", value: "3", confidence: 2 },
      { userId: "mia", value: null, confidence: null },
    ])
  })

  it("shows everything once revealed", () => {
    expect(hideVotes(votes, "revealed", "sam")).toEqual(votes)
    expect(hideVotes(votes, "arguing", "zoe")).toEqual(votes)
  })
})

describe("summariseByRole", () => {
  it("returns max and min per role, excluding no-value cards", () => {
    const votes = { a: "5", b: "8", c: "3", d: "?", e: "coffee" }
    const roles = { a: "dev" as const, b: "dev" as const, c: "qa" as const }
    const result = summariseByRole(votes, roles)
    const dev = result.find((r) => r.role === "dev")
    const qa = result.find((r) => r.role === "qa")
    expect(dev).toEqual({ role: "dev", max: "8", min: "5" })
    expect(qa).toEqual({ role: "qa", max: "3", min: "3" })
  })

  it("omits roles with no numeric votes", () => {
    const votes = { a: "?", b: "coffee" }
    const roles = { a: "dev" as const, b: "qa" as const }
    expect(summariseByRole(votes, roles)).toEqual([])
  })

  it("ignores players with no role in the per-role breakdown", () => {
    const votes = { a: "5", b: "8" }
    const roles = { a: "dev" as const }
    const result = summariseByRole(votes, roles)
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({ role: "dev", max: "5", min: "5" })
  })

  it("returns empty when roles map is empty", () => {
    expect(summariseByRole({ a: "5" }, {})).toEqual([])
  })

  it("handles a single role with one voter", () => {
    const result = summariseByRole({ x: "13" }, { x: "qa" as const })
    expect(result).toEqual([{ role: "qa", max: "13", min: "13" }])
  })
})

describe("canAgree", () => {
  it("only agrees a numeric deck value after reveal", () => {
    expect(canAgree("voting", "5", deck)).toBe(false)
    expect(canAgree("revealed", "5", deck)).toBe(true)
    expect(canAgree("arguing", "8", deck)).toBe(true)
    expect(canAgree("revealed", "4", deck)).toBe(true)
    expect(canAgree("revealed", "?", deck)).toBe(false)
    expect(canAgree("revealed", "coffee", deck)).toBe(false)
  })

  it("allows a positive custom number after reveal", () => {
    expect(canAgree("revealed", "4.5", deck)).toBe(true)
    expect(canAgree("arguing", "0", deck)).toBe(false)
  })
})
