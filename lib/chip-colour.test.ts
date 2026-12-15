import { expect, it } from "vitest"
import {
  CHIP_PALETTE,
  NEUTRAL_CHIP,
  chipColourFor,
  chipVars,
  ownerColour,
  visibleOwners,
} from "./chip-colour"

it("gives a user the same colour every time", () => {
  expect(chipColourFor("user-1")).toBe(chipColourFor("user-1"))
  expect(CHIP_PALETTE).toContain(chipColourFor("anyone"))
})

it("keeps the palette distinct from each other and from the neutral chip", () => {
  const faces = CHIP_PALETTE.map((c) => c.face)
  expect(new Set(faces).size).toBe(CHIP_PALETTE.length)
  expect(faces).not.toContain(NEUTRAL_CHIP.face)
})

it("spreads a table of players across several colours", () => {
  const ids = Array.from({ length: 8 }, (_, i) => `user-${i}`)
  const used = new Set(ids.map((id) => chipColourFor(id).face))
  expect(used.size).toBeGreaterThanOrEqual(5)
})

it("falls back to neutral with no owner and exposes css variables", () => {
  expect(ownerColour()).toBe(NEUTRAL_CHIP)
  expect(ownerColour("a")).toBe(chipColourFor("a"))
  expect(chipVars(NEUTRAL_CHIP)).toEqual({
    "--face": NEUTRAL_CHIP.face,
    "--edge": NEUTRAL_CHIP.edge,
    "--rim": NEUTRAL_CHIP.rim,
  })
})

it("keeps every owner when thinning a long composition to the visible discs", () => {
  expect(visibleOwners(["a", "b"], 7)).toEqual(["a", "b"])
  const many = ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"]
  const shown = visibleOwners(many, 7)
  expect(shown).toHaveLength(7)
  expect(new Set(shown)).toEqual(new Set(["a", "b", "c"]))
  expect(shown).toEqual([...shown].sort())
})

import { assignChipColours } from "./chip-colour"

const ids = (n: number) => Array.from({ length: n }, (_, i) => `user-${i}`)

it("gives up to 12 players in a room 12 distinct colours, whatever their ids hash to", () => {
  const colours = assignChipColours(ids(12))
  expect(new Set([...colours.values()].map((c) => c.face)).size).toBe(12)
  expect(colours.size).toBe(12)
})

it("honours each player's persisted slot and keeps it when someone joins later", () => {
  const slots = { "user-0": 7, "user-1": 2, "user-2": 11 }
  const before = assignChipColours(ids(3), slots)
  expect(before.get("user-0")).toBe(CHIP_PALETTE[7])
  const after = assignChipColours(["user-3", ...ids(3), "user-4"], {
    ...slots,
    "user-3": 0,
  })
  for (const id of ids(3)) expect(after.get(id)).toBe(before.get(id))
  expect(after.get("user-3")).toBe(CHIP_PALETTE[0])
  expect(new Set([...after.values()].map((c) => c.face)).size).toBe(5)
})

it("keeps join order stable for players without slots", () => {
  const first = assignChipColours(["a", "b"])
  const later = assignChipColours(["a", "b", "c"])
  expect(later.get("a")).toBe(first.get("a"))
  expect(later.get("b")).toBe(first.get("b"))
  expect(later.get("c")).not.toBe(first.get("a"))
  expect(later.get("c")).not.toBe(first.get("b"))
})

it("resolves slot clashes to one owner and only falls back to the hash beyond 12", () => {
  const clash = assignChipColours(["a", "b"], { a: 3, b: 3 })
  expect(clash.get("a")).toBe(CHIP_PALETTE[3])
  expect(clash.get("b")).not.toBe(CHIP_PALETTE[3])
  const crowd = assignChipColours(ids(14))
  expect(crowd.size).toBe(14)
  expect(crowd.get("user-12")).toBe(chipColourFor("user-12"))
  expect(crowd.get("user-0")).toBe(CHIP_PALETTE[0])
})
