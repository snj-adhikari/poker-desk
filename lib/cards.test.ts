import { describe, expect, it } from "vitest"
import {
  HOURS_DECK,
  LEGACY_HOURS_DECK,
  cardFace,
  generatedCard,
  isCustomValue,
} from "./cards"
import { space } from "./mock"

describe("cardFace", () => {
  it.each([
    ["1", "A", "Ace, 1 hour", "/cards/card-a.svg"],
    ["2", "2", "2 hours", "/cards/card-2.svg"],
    ["10", "10", "10 hours", "/cards/card-10.svg"],
    ["11", "J", "Jack, 11 hours", "/cards/card-j-jack.svg"],
    ["12", "Q", "Queen, 12 hours", "/cards/card-q.svg"],
    ["13", "K", "King, 13 hours", "/cards/card-k.svg"],
    ["15", "DR", "Dragon, 15 hours", "/cards/card-dr-dragon.svg"],
    ["16", "16", "Moon, 16 hours", "/cards/card-16.svg"],
    ["18", "18", "Rocket, 18 hours", "/cards/card-18.svg"],
    ["24", "24", "Fire, 24 hours", "/cards/card-fire.svg"],
  ])("maps %s to its named card", (value, rank, ariaLabel, art) => {
    expect(cardFace(value)).toMatchObject({ rank, ariaLabel, art })
    expect(cardFace(value).counted).toBe(true)
  })

  it.each([
    ["?", "Thinking joker", "No idea", "/cards/card-joker-thinking.svg"],
    ["coffee", "Coffee joker", "Break please", "/cards/card-joker-coffee.svg"],
    ["skip", "Skip", "Sitting this one out", "/cards/card-skip.svg"],
  ])("maps %s to a no-value card", (value, name, short, art) => {
    const face = cardFace(value)
    expect(face).toMatchObject({ name, short, art, counted: false })
    expect(face.ariaLabel).toBe(`${name}: ${short}, not counted`)
  })

  it("gives other values a generated card instead of art", () => {
    expect(cardFace("34")).toMatchObject({
      rank: "34",
      name: "34",
      ariaLabel: "34 hours",
      art: undefined,
      generated: generatedCard(34),
    })
    expect(cardFace("14").generated).toMatchObject({
      motif: "stars",
      pattern: "grid",
    })
    expect(cardFace("1").generated).toBeUndefined()
  })

  it("prints the value and unit", () => {
    expect(cardFace("15").short).toBe("15h")
    expect(cardFace("5", "points").short).toBe("5 pt")
    expect(cardFace("1", "points").ariaLabel).toBe("Ace, 1 point")
  })

  it("covers every mock deck value with a distinct rank", () => {
    const ranks = space.deck.map((v) => cardFace(v).rank)
    expect(new Set(ranks).size).toBe(space.deck.length)
  })
})

describe("generatedCard", () => {
  it("matches the design examples", () => {
    expect(generatedCard(17)).toMatchObject({
      index: 70,
      motif: "chevrons",
      pattern: "diagonal",
      background: "#5B1F4F",
      foreground: "#FFB38A",
    })
    expect(generatedCard(40)).toMatchObject({
      index: 3,
      motif: "leaves",
      pattern: "grid",
    })
  })

  it("gives every value from 0 to 191 its own design", () => {
    const indexes = Array.from(
      { length: 192 },
      (_, v) => generatedCard(v).index,
    )
    expect(new Set(indexes).size).toBe(192)
  })
})

describe("decks", () => {
  it("uses the new hours deck", () => {
    expect(HOURS_DECK).toEqual([
      ..."1 2 3 4 5 6 7 8 9 10 11 12 13 15 16 18 24".split(" "),
      "?",
      "coffee",
      "skip",
    ])
    expect(LEGACY_HOURS_DECK).toContain("34")
  })

  it("accepts custom values up to 40", () => {
    expect(isCustomValue("0.5")).toBe(true)
    expect(isCustomValue("40")).toBe(true)
    expect(isCustomValue("40.5")).toBe(false)
    expect(isCustomValue("0")).toBe(false)
    expect(isCustomValue("skip")).toBe(false)
  })
})
