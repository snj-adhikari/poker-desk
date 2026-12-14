export type ParticipantRole = "dev" | "qa"

export interface ChipWinner {
  userId: string
  amount: number
  distance: number
  groupAvg: number
}

export interface ChipResult {
  pot: number
  refunded: boolean
  winners: ChipWinner[]
  dealerTopUp: number
}

export const BLIND = 2

const avg = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length

export function computeChipResult(
  votes: Record<string, string>,
  roles: Record<string, ParticipantRole>,
  blind = BLIND,
): ChipResult {
  const numeric = Object.entries(votes)
    .map(([userId, value]) => ({ userId, n: Number(value) }))
    .filter(({ n }) => Number.isFinite(n) && n > 0)

  const pot = numeric.length * blind
  if (numeric.length === 0)
    return { pot: 0, refunded: true, winners: [], dealerTopUp: 0 }

  const devNums = numeric
    .filter((v) => roles[v.userId] === "dev")
    .map((v) => v.n)
  const qaNums = numeric.filter((v) => roles[v.userId] === "qa").map((v) => v.n)
  const overallAvg = avg(numeric.map((v) => v.n))
  const devAvg = devNums.length ? avg(devNums) : null
  const qaAvg = qaNums.length ? avg(qaNums) : null

  const withDistance = numeric.map(({ userId, n }) => {
    const role = roles[userId]
    const groupAvg =
      role === "dev" && devAvg !== null
        ? devAvg
        : role === "qa" && qaAvg !== null
          ? qaAvg
          : overallAvg
    return { userId, distance: Math.abs(n - groupAvg), groupAvg }
  })

  const minDist = Math.min(...withDistance.map((w) => w.distance))
  const tied = withDistance.filter((w) => w.distance === minDist)

  if (tied.length === numeric.length) {
    return { pot, refunded: true, winners: [], dealerTopUp: 0 }
  }

  const share = Math.ceil(pot / tied.length)
  const dealerTopUp = tied.length * share - pot

  return {
    pot,
    refunded: false,
    winners: tied.map((w) => ({ ...w, amount: share })),
    dealerTopUp,
  }
}

export interface ProfileDelta {
  userId: string
  netDelta: number
  isWinner: boolean
}

export function profileDeltas(
  ledger: { userId: string; blind: number; winnings: number }[],
  loggedInIds: Set<string>,
  winnerIds: Set<string>,
): ProfileDelta[] {
  return ledger
    .filter((e) => loggedInIds.has(e.userId))
    .map((e) => ({
      userId: e.userId,
      netDelta: e.winnings - e.blind,
      isWinner: winnerIds.has(e.userId),
    }))
}

const DENOMS = [100, 25, 5, 1] as const

export function chipDenominations(
  balance: number,
): { denom: number; count: number }[] {
  const result: { denom: number; count: number }[] = []
  let rem = Math.max(0, Math.floor(balance))
  for (const d of DENOMS) {
    const count = Math.floor(rem / d)
    if (count > 0) result.push({ denom: d, count })
    rem %= d
  }
  return result
}
