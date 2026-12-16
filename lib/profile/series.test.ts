import { describe, expect, it } from "vitest"
import {
  cumulativeNet,
  monthlyResults,
  sortDistribution,
  summariseEstimates,
  winRate,
} from "./series"

const at = (iso: string) => new Date(`${iso}T10:00:00Z`)

describe("winRate", () => {
  it("rounds and guards zero rounds", () => {
    expect(winRate(0, 0)).toBe(0)
    expect(winRate(3, 1)).toBe(33)
  })
})

describe("cumulativeNet", () => {
  it("accumulates in date order and keeps the last value per day", () => {
    const points = cumulativeNet([
      { at: at("2026-02-02"), blind: 2, winnings: 0 },
      { at: at("2026-02-01"), blind: 2, winnings: 6 },
      { at: at("2026-02-02"), blind: 2, winnings: 0 },
    ])
    expect(points.map((p) => p.value)).toEqual([4, 0])
  })

  it("is empty with no rows", () => {
    expect(cumulativeNet([])).toEqual([])
  })
})

describe("monthlyResults", () => {
  it("counts a win only when winnings beat the blind", () => {
    const [jan, feb] = monthlyResults([
      { at: at("2026-01-05"), blind: 2, winnings: 6 },
      { at: at("2026-01-06"), blind: 2, winnings: 0 },
      { at: at("2026-02-01"), blind: 2, winnings: 2 },
    ])
    expect(jan).toMatchObject({ played: 2, won: 1, rate: 50 })
    expect(feb).toMatchObject({ played: 1, won: 0, rate: 0 })
  })
})

describe("summariseEstimates", () => {
  it("counts exact matches and the mean absolute deviation", () => {
    expect(
      summariseEstimates([
        { value: "5", finalValue: "5" },
        { value: "3", finalValue: "8" },
        { value: "?", finalValue: "8" },
      ]),
    ).toEqual({ exactMatches: 1, averageDeviation: 2.5 })
  })

  it("has no deviation without numeric votes", () => {
    expect(summariseEstimates([]).averageDeviation).toBeNull()
  })
})

describe("sortDistribution", () => {
  it("orders numbers first, then symbols", () => {
    expect(
      sortDistribution([
        { value: "?", count: 1 },
        { value: "13", count: 2 },
        { value: "2", count: 3 },
      ]).map((r) => r.value),
    ).toEqual(["2", "13", "?"])
  })
})
