import { summarise } from "./table"

export const BONUS_EXACT = 10
export const BONUS_NEAR = 5
export const BONUS_ARGUED_HIGH = 5

export interface BonusResult {
  userId: string
  bonus: number
  reason: string[]
}

export interface AgreementResult {
  agreed: boolean
  groupAvg: number
  min: string
  max: string
  spread: number
  above: string[]
  below: string[]
}

export interface PenaltyResult {
  lowestUserId: string | null
  skip: boolean
}

function deckStep(value: string, finalValue: string, deck: string[]): number {
  const ordered = deck
    .filter((v) => Number.isFinite(Number(v)) && Number(v) > 0)
    .sort((a, b) => Number(a) - Number(b))
  const ai = ordered.indexOf(value)
  const bi = ordered.indexOf(finalValue)
  if (ai < 0 || bi < 0) return Infinity
  return Math.abs(ai - bi)
}

export function computeBonuses(
  votes: Record<string, string>,
  arguedPoints: Record<string, string>,
  finalValue: string,
  deck: string[],
  initialAvg: number,
): BonusResult[] {
  const finalN = Number(finalValue)
  if (!Number.isFinite(finalN) || finalN <= 0) return []

  const results: BonusResult[] = []
  for (const [userId, rawVote] of Object.entries(votes)) {
    const effective = arguedPoints[userId] ?? rawVote
    const n = Number(effective)
    if (!Number.isFinite(n) || n <= 0) continue

    let bonus = 0
    const reason: string[] = []

    const exact = effective === finalValue
    const near = !exact && deckStep(effective, finalValue, deck) <= 1

    if (exact) {
      bonus += BONUS_EXACT
      reason.push("exact match")
    } else if (near) {
      bonus += BONUS_NEAR
      reason.push("within 1 step")
    }

    if (near && n > initialAvg && finalN > initialAvg) {
      bonus += BONUS_ARGUED_HIGH
      reason.push("argued high, final moved toward")
    }

    if (bonus > 0) results.push({ userId, bonus, reason })
  }
  return results
}

export function detectAgreement(
  votes: Record<string, string>,
  threshold = 1,
  deck: string[] = [],
): AgreementResult {
  const summary = summarise(votes, deck)
  const numeric = Object.entries(votes)
    .map(([userId, v]) => ({ userId, n: Number(v) }))
    .filter(({ n }) => Number.isFinite(n) && n > 0)

  if (!numeric.length || summary.mean === undefined) {
    return {
      agreed: false,
      groupAvg: 0,
      min: "-",
      max: "-",
      spread: 0,
      above: [],
      below: [],
    }
  }

  const avg = summary.mean
  const ordered = deck
    .filter((v) => Number.isFinite(Number(v)) && Number(v) > 0)
    .sort((a, b) => Number(a) - Number(b))

  const steps = numeric.map(({ n }) => {
    const v = String(n)
    const idx = ordered.indexOf(v)
    return idx >= 0 ? idx : ordered.findIndex((d) => Number(d) >= n)
  })
  const stepSpread =
    steps.length > 0 ? Math.max(...steps) - Math.min(...steps) : 0
  const agreed = stepSpread <= threshold

  return {
    agreed,
    groupAvg: avg,
    min: summary.minValue ?? "-",
    max: summary.maxValue ?? "-",
    spread: summary.spread ?? 0,
    above: numeric.filter(({ n }) => n > avg).map(({ userId }) => userId),
    below: numeric.filter(({ n }) => n < avg).map(({ userId }) => userId),
  }
}

export function findLowestVoter(votes: Record<string, string>): PenaltyResult {
  const numeric = Object.entries(votes)
    .map(([userId, v]) => ({ userId, n: Number(v) }))
    .filter(({ n }) => Number.isFinite(n) && n > 0)

  if (!numeric.length) return { lowestUserId: null, skip: true }

  const min = Math.min(...numeric.map(({ n }) => n))
  const lowest = numeric.filter(({ n }) => n === min)

  if (lowest.length !== 1) return { lowestUserId: null, skip: true }
  return { lowestUserId: lowest[0].userId, skip: false }
}
