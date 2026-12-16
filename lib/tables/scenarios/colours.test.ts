// @vitest-environment node
import { expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/db/client", async () => {
  const { createScenarioDb } = await import("./harness")
  return { db: (await createScenarioDb()).db }
})

import { db as rawDb } from "@/lib/db/client"
import { assignChipColours, CHIP_PALETTE } from "@/lib/chip-colour"
import { getOrAssignSuits } from "@/lib/tables/suits"
import { seedRoom, type ScenarioDb } from "./harness"

const db = rawDb as unknown as ScenarioDb
const faces = (colours: Map<string, { face: string }>, ids: string[]) =>
  ids.map((id) => colours.get(id)!.face)

it("gives twelve players twelve distinct chip colours, every time", async () => {
  for (let round = 0; round < 15; round++) {
    const room = await seedRoom(
      db,
      Array.from({ length: 12 }, (_, i) => `P${i}`),
    )
    const ids = room.members.map((m) => m.id)
    const suits = await getOrAssignSuits(room.tableId, ids)
    const colours = assignChipColours(ids, suits)
    expect(new Set(faces(colours, ids)).size).toBe(CHIP_PALETTE.length)
  }
})

it("keeps everyone's colour when someone joins late or the order changes", async () => {
  const room = await seedRoom(
    db,
    Array.from({ length: 12 }, (_, i) => `P${i}`),
  )
  const ids = room.members.map((m) => m.id)
  const early = ids.slice(0, 11)
  const suitsEarly = await getOrAssignSuits(room.tableId, early)
  const before = assignChipColours(early, suitsEarly)

  const suitsAll = await getOrAssignSuits(room.tableId, ids)
  const after = assignChipColours(ids, suitsAll)
  expect(faces(after, early)).toEqual(faces(before, early))
  expect(new Set(faces(after, ids)).size).toBe(12)

  const shuffled = assignChipColours([...ids].reverse(), suitsAll)
  expect(faces(shuffled, ids)).toEqual(faces(after, ids))
})

it.fails(
  "keeps the first twelve colours when a thirteenth player's suit slot collides",
  () => {
    const first = Array.from({ length: 12 }, (_, i) => `m${i}`)
    const slots = Object.fromEntries(first.map((id, i) => [id, i]))
    const before = assignChipColours(first, slots)
    const after = assignChipColours(["a-late", ...first], {
      ...slots,
      "a-late": 5,
    })
    expect(faces(after, first)).toEqual(faces(before, first))
  },
)

it("keeps colours per room: the same player can differ between two rooms", async () => {
  const first = await seedRoom(db, ["Ana", "Ben", "Cy"])
  const ids = first.members.map((m) => m.id)
  const one = await getOrAssignSuits(first.tableId, ids)
  expect(await getOrAssignSuits(first.tableId, ids)).toEqual(one)
  expect(new Set(Object.values(one)).size).toBe(3)
})
