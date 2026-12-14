import { HOURS_DECK } from "@/lib/cards"
import { expect, it } from "vitest"
import { DEFAULT_DECK } from "./schemas"

it("defaults new spaces to the named-card hours deck", () => {
  expect(DEFAULT_DECK).toEqual(HOURS_DECK)
})
