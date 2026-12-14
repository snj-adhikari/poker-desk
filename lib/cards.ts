import type { Unit } from "@/lib/types"

export const HOURS_DECK = [
  ..."1 2 3 4 5 6 7 8 9 10 11 12 13 15 16 18 24".split(" "),
  "?",
  "coffee",
  "skip",
]

/** The default hours deck before the named-card deck; spaces still on it are migrated. */
export const LEGACY_HOURS_DECK = [
  ..."1 2 3 4 5 6 7 8 9 10 13 15 16 21 34".split(" "),
  "?",
  "coffee",
]

export const MAX_CUSTOM = 40

export const isCustomValue = (value: string) =>
  /^\d+(\.\d+)?$/.test(value) &&
  Number(value) > 0 &&
  Number(value) <= MAX_CUSTOM

const MOTIFS = [
  "waves",
  "stars",
  "rings",
  "leaves",
  "chevrons",
  "dots",
] as const
const PAIRS = [
  ["#2A2350", "#F2409A"],
  ["#0F5E63", "#B8E05A"],
  ["#4B3FE0", "#9FD3FF"],
  ["#5B1F4F", "#FFB38A"],
  ["#1F4D2E", "#8FE3B0"],
  ["#8A3A12", "#F4D08A"],
  ["#1E3A8A", "#FF7A6B"],
  ["#2B2B33", "#E2B84B"],
] as const
const PATTERNS = ["grid", "diagonal", "bold", "brick"] as const

export interface GeneratedCard {
  index: number
  motif: (typeof MOTIFS)[number]
  pattern: (typeof PATTERNS)[number]
  background: string
  foreground: string
}

/** 139 is coprime with 192, so every value from 0 to 191 gets its own motif, colour and pattern. */
export function generatedCard(value: number): GeneratedCard {
  const index = (Math.floor(value) * 139 + 11) % 192
  const [background, foreground] = PAIRS[Math.floor(index / 6) % 8]
  return {
    index,
    motif: MOTIFS[index % 6],
    pattern: PATTERNS[Math.floor(index / 48)],
    background,
    foreground,
  }
}

export interface CardFace {
  rank: string
  name: string
  short: string
  ariaLabel: string
  special: boolean
  counted: boolean
  art?: string
  generated?: GeneratedCard
  /** True when the art SVG has built-in corner boxes + centre plate (J, Q, K, special named). */
  hasPlate?: boolean
}

const NAMED: Record<number, [rank: string, name: string, art: string]> = {
  1: ["A", "Ace", "card-a"],
  11: ["J", "Jack", "card-j-jack"],
  12: ["Q", "Queen", "card-q"],
  13: ["K", "King", "card-k"],
  15: ["DR", "Dragon", "card-dr-dragon"],
  16: ["16", "Moon", "card-16"],
  18: ["18", "Rocket", "card-18"],
  24: ["24", "Fire", "card-fire"],
}

const NO_VALUE: Record<string, [name: string, short: string, art: string]> = {
  "?": ["Thinking joker", "No idea", "card-joker-thinking"],
  coffee: ["Coffee joker", "Break please", "card-joker-coffee"],
  skip: ["Skip", "Sitting this one out", "card-skip"],
}

function spoken(n: number, unit: Unit) {
  const word = unit === "hours" ? "hour" : "point"
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

export function cardFace(value: string, unit: Unit = "hours"): CardFace {
  const noValue = NO_VALUE[value]
  if (noValue) {
    const [name, short, art] = noValue
    return {
      rank: value === "?" ? "?" : name,
      name,
      short,
      ariaLabel: `${name}: ${short}, not counted`,
      special: true,
      counted: false,
      art: `/cards/${art}.svg`,
    }
  }
  const n = Number(value)
  if (value === "" || !Number.isFinite(n) || n < 0)
    return {
      rank: value,
      name: value,
      short: value,
      ariaLabel: value,
      special: true,
      counted: false,
    }
  const named =
    NAMED[n] ??
    (n >= 2 && n <= 10 && Number.isInteger(n)
      ? [value, value, `card-${n}`]
      : undefined)
  const [rank, name] = named ?? [value, value]
  const amount = spoken(n, unit)
  return {
    rank,
    name,
    short: unit === "hours" ? `${value}h` : `${value} pt`,
    ariaLabel: name === value ? amount : `${name}, ${amount}`,
    special: n > 13,
    counted: n > 0,
    art: named && `/cards/${named[2]}.svg`,
    generated: named ? undefined : generatedCard(n),
    hasPlate: named !== undefined && n >= 11,
  }
}
