export type Suit = "hearts" | "diamonds" | "clubs" | "spades"

export interface PlayerSuit {
  suit: Suit
  variant: number
}

export interface SuitPalette {
  back: string
  backDot: string
  accent: string
  symbol: string
}

const SUITS: Suit[] = ["hearts", "diamonds", "clubs", "spades"]
const N_VARIANTS = 3
const N_UNIQUE = 10

const PALETTES: Record<Suit, SuitPalette[]> = {
  hearts: [
    { back: "#8B1A1A", backDot: "#B02020", accent: "#FF4D78", symbol: "♥" },
    { back: "#5C0A26", backDot: "#7A1230", accent: "#FF8C69", symbol: "♥" },
    { back: "#6B1035", backDot: "#8A1545", accent: "#FF69B4", symbol: "♥" },
  ],
  diamonds: [
    { back: "#7A3B00", backDot: "#9A4B00", accent: "#FFB347", symbol: "♦" },
    { back: "#7A2900", backDot: "#9A3300", accent: "#FF8C42", symbol: "♦" },
    { back: "#6B5000", backDot: "#8B6500", accent: "#FFCD3C", symbol: "♦" },
  ],
  clubs: [
    { back: "#0A3D3D", backDot: "#0A5050", accent: "#4DD9C0", symbol: "♣" },
    { back: "#0A2B3D", backDot: "#0A3A54", accent: "#4DB8E8", symbol: "♣" },
    { back: "#1A3D1A", backDot: "#204D20", accent: "#5DD87A", symbol: "♣" },
  ],
  spades: [
    { back: "#1A1A2E", backDot: "#25253F", accent: "#8B7FE8", symbol: "♠" },
    { back: "#1E1E2E", backDot: "#2A2A40", accent: "#C77DFF", symbol: "♠" },
    { back: "#1A2030", backDot: "#252B40", accent: "#7B9FBF", symbol: "♠" },
  ],
}

export const N_COMBOS = SUITS.length * N_VARIANTS

export const COMBOS: PlayerSuit[] = Array.from(
  { length: SUITS.length * N_VARIANTS },
  (_, i) => ({
    suit: SUITS[i % SUITS.length],
    variant: Math.floor(i / SUITS.length),
  }),
)

export function hashUserId(userId: string): number {
  let h = 0
  for (let i = 0; i < userId.length; i++) {
    h = (Math.imul(31, h) + userId.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

/** Assigns a unique suit+variant to each userId (sorted for stability). Past N_UNIQUE players may repeat. */
export function assignSuits(userIds: string[]): Map<string, PlayerSuit> {
  const sorted = [...userIds].sort()
  const result = new Map<string, PlayerSuit>()
  for (let i = 0; i < sorted.length; i++) {
    if (i < N_UNIQUE) {
      result.set(sorted[i], COMBOS[i])
    } else {
      result.set(sorted[i], COMBOS[hashUserId(sorted[i]) % COMBOS.length])
    }
  }
  return result
}

export function suitPalette(ps: PlayerSuit): SuitPalette {
  return PALETTES[ps.suit][ps.variant]
}

export function suitFromIndex(index: number): PlayerSuit {
  return COMBOS[index % N_COMBOS]
}

/** Pure: assign suit indices to new users given already-used indices in this table. */
export function pickNewSuits(
  newUserIds: string[],
  usedIndices: number[],
): Record<string, number> {
  const pool = Array.from({ length: N_COMBOS }, (_, i) => i).filter(
    (i) => !usedIndices.includes(i),
  )
  const result: Record<string, number> = {}
  for (const userId of newUserIds) {
    if (pool.length > 0) {
      const slot = Math.floor(Math.random() * pool.length)
      result[userId] = pool.splice(slot, 1)[0]
    } else {
      result[userId] = Math.floor(Math.random() * N_COMBOS)
    }
  }
  return result
}
