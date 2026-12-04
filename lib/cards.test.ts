import { describe, expect, it } from "vitest"
import { cardFace } from "./cards"
import { space } from "./mock"

describe("cardFace", () => {
  it.each([
    ["1", "A", "A · 1h", "Ace, 1 hour"],
    ["2", "2", "2 · 2h", "2 hours"],
    ["3", "3", "3 · 3h", "3 hours"],
    ["5", "5", "5 · 5h", "5 hours"],
    ["8", "8", "8 · 8h", "8 hours"],
    ["13", "K", "K · 13h", "King, 13 hours"],
    ["21", "JK", "JK · 21h", "Joker, 21 hours"],
    ["34", "DR", "DR · 34h", "Dragon, 34 hours"],
    ["?", "?", "?", "Not sure"],
    ["coffee", "☕", "Break", "Coffee break"],
  ])("maps %s", (value, rank, short, ariaLabel) => {
    expect(cardFace(value)).toMatchObject({ rank, short, ariaLabel })
  })

  it("covers every mock deck value with a distinct rank", () => {
    const ranks = space.deck.map((v) => cardFace(v).rank)
    expect(new Set(ranks).size).toBe(space.deck.length)
  })

  it("maps court and wild cards and points", () => {
    expect(cardFace("11").rank).toBe("J")
    expect(cardFace("12").rank).toBe("Q")
    expect(cardFace("14").name).toBe("Wild")
    expect(cardFace("15").name).toBe("Super wild")
    expect(cardFace("14").special).toBe(true)
    expect(cardFace("5", "points").short).toBe("5 · 5pt")
    expect(cardFace("1", "points").ariaLabel).toBe("Ace, 1 point")
  })
})
