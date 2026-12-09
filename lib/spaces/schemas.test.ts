import { expect, it } from "vitest"
import { DEFAULT_DECK } from "./schemas"

it("offers a practical continuous hours deck", () => {
  expect(DEFAULT_DECK).toEqual([
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "13",
    "15",
    "16",
    "21",
    "34",
    "?",
    "coffee",
  ])
})
