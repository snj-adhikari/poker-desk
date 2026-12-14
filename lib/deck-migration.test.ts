import { readFileSync, readdirSync } from "node:fs"
import { expect, it } from "vitest"
import { HOURS_DECK, LEGACY_HOURS_DECK } from "./cards"

it("moves only spaces still on the old default deck to the new one", () => {
  const file = readdirSync("drizzle").find((f) => f.endsWith("_new_deck.sql"))
  expect(file).toBeDefined()
  const sql = readFileSync(`drizzle/${file}`, "utf8")
  const decks = [...sql.matchAll(/'(\[[^']*\])'::jsonb/g)].map((m) =>
    JSON.parse(m[1]),
  )
  expect(sql).toMatch(/UPDATE "space" SET "deck" =/)
  expect(decks).toEqual([HOURS_DECK, LEGACY_HOURS_DECK])
})
