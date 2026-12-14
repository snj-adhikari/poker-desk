import { describe, expect, it } from "vitest"
import { N_COMBOS, pickNewSuits } from "@/lib/player-suit"

describe("pickNewSuits", () => {
  it("assigns unique indices for the first N_COMBOS users", () => {
    const ids = Array.from({ length: N_COMBOS }, (_, i) => `u${i}`)
    const result = pickNewSuits(ids, [])
    const values = Object.values(result)
    expect(values).toHaveLength(N_COMBOS)
    expect(new Set(values).size).toBe(N_COMBOS)
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(N_COMBOS)
    }
  })

  it("does not assign an index already in usedIndices", () => {
    const used = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    const result = pickNewSuits(["a", "b"], used)
    for (const idx of Object.values(result)) {
      expect(used).not.toContain(idx)
    }
  })

  it("still returns valid indices when all slots are taken", () => {
    const used = Array.from({ length: N_COMBOS }, (_, i) => i)
    const result = pickNewSuits(["x", "y", "z"], used)
    expect(Object.keys(result)).toHaveLength(3)
    for (const idx of Object.values(result)) {
      expect(idx).toBeGreaterThanOrEqual(0)
      expect(idx).toBeLessThan(N_COMBOS)
    }
  })

  it("returns empty for no new users", () => {
    expect(pickNewSuits([], [0, 1])).toEqual({})
  })

  it("assigns distinct indices within a single batch when slots remain", () => {
    const result = pickNewSuits(["a", "b", "c"], [])
    const values = Object.values(result)
    expect(new Set(values).size).toBe(values.length)
  })
})
