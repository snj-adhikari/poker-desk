import type { Unit } from "@/lib/types"

export interface CardFace {
  rank: string
  suit: string
  name: string
  short: string
  ariaLabel: string
  special: boolean
}

const COURT: Record<number, [string, string]> = {
  1: ["A", "Ace"],
  11: ["J", "Jack"],
  12: ["Q", "Queen"],
  13: ["K", "King"],
}

const SPECIAL: Record<number, [string, string]> = {
  14: ["W", "Wild"],
  15: ["W+", "Super wild"],
  21: ["JK", "Joker"],
  34: ["DR", "Dragon"],
  55: ["PX", "Phoenix"],
  89: ["KR", "Kraken"],
}

const SUITS = ["♠", "♥", "♦", "♣"]
const UNIT_SHORT: Record<Unit, string> = { hours: "h", points: "pt" }

function spoken(n: number, unit: Unit) {
  const word = unit === "hours" ? "hour" : "point"
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

export function cardFace(value: string, unit: Unit = "hours"): CardFace {
  if (value === "?")
    return {
      rank: "?",
      suit: "★",
      name: "Not sure",
      short: "?",
      ariaLabel: "Not sure",
      special: true,
    }
  if (value === "coffee")
    return {
      rank: "☕",
      suit: "★",
      name: "Coffee break",
      short: "Break",
      ariaLabel: "Coffee break",
      special: true,
    }
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0)
    return {
      rank: value,
      suit: "★",
      name: value,
      short: value,
      ariaLabel: value,
      special: true,
    }
  const special = n > 13
  const [rank, name] = COURT[n] ??
    SPECIAL[n] ?? [String(n), special ? `Special ${n}` : String(n)]
  const short = `${rank} · ${n}${UNIT_SHORT[unit]}`
  const amount = spoken(n, unit)
  return {
    rank,
    suit: special ? "★" : SUITS[n % SUITS.length],
    name,
    short,
    ariaLabel: name === String(n) ? amount : `${name}, ${amount}`,
    special,
  }
}
