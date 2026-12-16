import {
  computeChipResult,
  profileDeltas,
  type ChipResult,
  type ParticipantRole,
} from "@/lib/chips"

export interface LedgerRow {
  userId: string
  blind: number
  winnings: number
}

export interface Settlement {
  result: ChipResult
  ledger: LedgerRow[]
  balanceDeltas: { userId: string; amount: number }[]
  profiles: { userId: string; net: number; won: boolean }[]
  chipsWon: { userId: string; amount: number }[]
}

export function settleRound(input: {
  votes: Record<string, string>
  roles: Record<string, ParticipantRole>
  ledger: LedgerRow[]
  loggedInIds: Set<string>
}): Settlement {
  const result = computeChipResult(input.votes, input.roles)
  if (result.refunded) {
    const ledger = input.ledger.map((row) =>
      row.blind > 0 ? { ...row, winnings: row.blind } : row,
    )
    return {
      result,
      ledger,
      balanceDeltas: input.ledger
        .filter((row) => row.blind > 0)
        .map((row) => ({ userId: row.userId, amount: row.blind })),
      profiles: [],
      chipsWon: [],
    }
  }
  const won = new Map(result.winners.map((w) => [w.userId, w.amount]))
  const ledger = input.ledger.map((row) => ({
    ...row,
    winnings: won.get(row.userId) ?? row.winnings,
  }))
  return {
    result,
    ledger,
    balanceDeltas: result.winners.map((w) => ({
      userId: w.userId,
      amount: w.amount,
    })),
    profiles: profileDeltas(ledger, input.loggedInIds, new Set(won.keys())).map(
      (d) => ({ userId: d.userId, net: d.netDelta, won: d.isWinner }),
    ),
    chipsWon: result.winners.map((w) => ({
      userId: w.userId,
      amount: w.amount,
    })),
  }
}
