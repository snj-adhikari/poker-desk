import { describe, expect, it } from "vitest"
import { assignSuits, suitPalette } from "./player-suit"

describe("assignSuits", () => {
  it("is stable: same userIds always produce the same assignment", () => {
    const ids = ["alice", "bob", "carol"]
    const a = assignSuits(ids)
    const b = assignSuits(ids)
    for (const id of ids) {
      expect(a.get(id)).toEqual(b.get(id))
    }
  })

  it("is stable regardless of input order", () => {
    const ids = ["alice", "bob", "carol", "dave"]
    const a = assignSuits(ids)
    const b = assignSuits([...ids].reverse())
    for (const id of ids) {
      expect(a.get(id)).toEqual(b.get(id))
    }
  })

  it("gives each of 4 players a unique suit", () => {
    const ids = ["p1", "p2", "p3", "p4"]
    const suits = assignSuits(ids)
    const combos = ids.map((id) => suits.get(id)!)
    const keys = combos.map((s) => `${s.suit}/${s.variant}`)
    expect(new Set(keys).size).toBe(4)
  })

  it("gives each of 5 players a unique suit+variant", () => {
    const ids = ["p1", "p2", "p3", "p4", "p5"]
    const suits = assignSuits(ids)
    const combos = ids.map((id) => suits.get(id)!)
    const keys = combos.map((s) => `${s.suit}/${s.variant}`)
    expect(new Set(keys).size).toBe(5)
  })

  it("gives each of 10 players a unique suit+variant", () => {
    const ids = Array.from({ length: 10 }, (_, i) => `player-${i}`)
    const suits = assignSuits(ids)
    const keys = ids.map((id) => {
      const s = suits.get(id)!
      return `${s.suit}/${s.variant}`
    })
    expect(new Set(keys).size).toBe(10)
  })

  it("still assigns deterministically past 10 players", () => {
    const ids = Array.from({ length: 12 }, (_, i) => `player-${i}`)
    const a = assignSuits(ids)
    const b = assignSuits(ids)
    for (const id of ids) {
      expect(a.get(id)).toEqual(b.get(id))
    }
  })

  it("suits hearts and diamonds are red-toned variants", () => {
    const ids = ["a", "b"]
    const suits = assignSuits(ids)
    for (const id of ids) {
      const ps = suits.get(id)!
      if (ps.suit === "hearts" || ps.suit === "diamonds") {
        const palette = suitPalette(ps)
        expect(palette.symbol).toMatch(/[♥♦]/)
      }
    }
  })

  it("suits clubs and spades are dark-toned variants", () => {
    const ids = ["a", "b"]
    const suits = assignSuits(ids)
    for (const id of ids) {
      const ps = suits.get(id)!
      if (ps.suit === "clubs" || ps.suit === "spades") {
        const palette = suitPalette(ps)
        expect(palette.symbol).toMatch(/[♣♠]/)
      }
    }
  })
})
