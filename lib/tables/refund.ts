import { and, eq, inArray, sql, type SQL } from "drizzle-orm"
import type { db } from "@/lib/db/client"
import {
  round,
  roundChipLedger,
  roundChipResult,
  tableChipBalance,
  ticket,
  user,
  userChipProfile,
  vote,
} from "@/lib/db/schema"

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

const add = (map: Map<string, number>, key: string, amount: number) =>
  map.set(key, (map.get(key) ?? 0) + amount)

/**
 * Undoes every chip movement of the rounds on the tickets matched by `removing`,
 * so deleting those tickets leaves no pot behind. Call it inside a transaction
 * that already holds the table lock, before deleting the tickets.
 */
export async function refundRemovedTickets(
  tx: Transaction,
  tableId: string,
  dealerId: string | null,
  removing: SQL | undefined,
) {
  const rounds = tx
    .select({ id: round.id })
    .from(round)
    .where(
      inArray(
        round.ticketId,
        tx.select({ id: ticket.id }).from(ticket).where(removing),
      ),
    )
  const [ledger, results, voters] = await Promise.all([
    tx
      .select({
        roundId: roundChipLedger.roundId,
        userId: roundChipLedger.userId,
        blind: roundChipLedger.blind,
        winnings: roundChipLedger.winnings,
      })
      .from(roundChipLedger)
      .where(inArray(roundChipLedger.roundId, rounds)),
    tx
      .select({
        roundId: roundChipResult.roundId,
        refunded: roundChipResult.refunded,
        dealerTopUp: roundChipResult.dealerTopUp,
      })
      .from(roundChipResult)
      .where(inArray(roundChipResult.roundId, rounds)),
    tx
      .select({ roundId: vote.roundId, userId: vote.userId })
      .from(vote)
      .innerJoin(user, eq(user.id, vote.userId))
      .where(and(inArray(vote.roundId, rounds), eq(user.isAnonymous, false))),
  ])
  if (!ledger.length && !results.some((r) => r.dealerTopUp > 0)) return

  const result = new Map(results.map((r) => [r.roundId, r]))
  const loggedIn = new Set(voters.map((v) => `${v.roundId}:${v.userId}`))
  const balance = new Map<string, number>()
  const net = new Map<string, number>()
  const played = new Map<string, number>()
  const won = new Map<string, number>()

  for (const row of ledger) {
    add(balance, row.userId, row.blind - row.winnings)
    const settled = result.get(row.roundId)
    if (!settled || settled.refunded) continue
    if (!loggedIn.has(`${row.roundId}:${row.userId}`)) continue
    add(net, row.userId, row.blind - row.winnings)
    add(played, row.userId, 1)
    if (row.winnings > 0) add(won, row.userId, 1)
  }

  const topUp = results.reduce((sum, r) => sum + r.dealerTopUp, 0)
  if (topUp > 0 && dealerId) {
    add(balance, dealerId, topUp)
    const [dealer] = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.id, dealerId), eq(user.isAnonymous, false)))
    if (dealer) add(net, dealerId, topUp)
  }

  for (const [userId, amount] of balance)
    if (amount !== 0)
      await tx
        .update(tableChipBalance)
        .set({ balance: sql`${tableChipBalance.balance} + ${amount}` })
        .where(
          and(
            eq(tableChipBalance.tableId, tableId),
            eq(tableChipBalance.userId, userId),
          ),
        )
  for (const [userId, amount] of net)
    await tx
      .update(userChipProfile)
      .set({
        netChips: sql`${userChipProfile.netChips} + ${amount}`,
        roundsPlayed: sql`${userChipProfile.roundsPlayed} - ${played.get(userId) ?? 0}`,
        roundsWon: sql`${userChipProfile.roundsWon} - ${won.get(userId) ?? 0}`,
      })
      .where(eq(userChipProfile.userId, userId))
}
