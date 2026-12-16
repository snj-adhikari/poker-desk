import "server-only"

import { and, count, desc, eq, sql } from "drizzle-orm"

import { db } from "@/lib/db/client"
import {
  pokerTable,
  round,
  roundChipLedger,
  space,
  tableChipBalance,
  ticketBonusLedger,
  ticketFinalise,
  userChipProfile,
  vote,
} from "@/lib/db/schema"
import { sortDistribution, summariseEstimates, type LedgerRow } from "./series"

export async function getChipProfile(userId: string) {
  const [row] = await db
    .select({
      netChips: userChipProfile.netChips,
      roundsPlayed: userChipProfile.roundsPlayed,
      roundsWon: userChipProfile.roundsWon,
    })
    .from(userChipProfile)
    .where(eq(userChipProfile.userId, userId))
    .limit(1)
  return row ?? { netChips: 0, roundsPlayed: 0, roundsWon: 0 }
}

export async function getRoomBalances(userId: string) {
  return db
    .select({
      tableId: pokerTable.id,
      tableName: pokerTable.name,
      spaceSlug: space.slug,
      spaceName: space.name,
      balance: tableChipBalance.balance,
    })
    .from(tableChipBalance)
    .innerJoin(pokerTable, eq(pokerTable.id, tableChipBalance.tableId))
    .innerJoin(space, eq(space.id, pokerTable.spaceId))
    .where(eq(tableChipBalance.userId, userId))
    .orderBy(desc(tableChipBalance.balance))
}

export async function getLedgerRows(userId: string): Promise<LedgerRow[]> {
  return db
    .select({
      at: sql<Date>`coalesce(${round.revealedAt}, ${round.createdAt})`.mapWith(
        (v) => new Date(v),
      ),
      blind: roundChipLedger.blind,
      winnings: roundChipLedger.winnings,
    })
    .from(roundChipLedger)
    .innerJoin(round, eq(round.id, roundChipLedger.roundId))
    .where(eq(roundChipLedger.userId, userId))
}

export async function getBonusTotals(userId: string) {
  const [row] = await db
    .select({
      earned: count(),
      total: sql<number>`coalesce(sum(${ticketBonusLedger.bonus}), 0)`.mapWith(
        Number,
      ),
    })
    .from(ticketBonusLedger)
    .where(eq(ticketBonusLedger.userId, userId))
  return { earned: row?.earned ?? 0, total: row?.total ?? 0 }
}

export async function getEstimateStats(userId: string) {
  const rows = await db
    .select({ value: vote.value, finalValue: ticketFinalise.finalValue })
    .from(vote)
    .innerJoin(round, eq(round.id, vote.roundId))
    .innerJoin(ticketFinalise, eq(ticketFinalise.ticketId, round.ticketId))
    .where(
      and(
        eq(vote.userId, userId),
        sql`${round.n} = (select max(r2.n) from "round" as r2 where r2.ticket_id = ${round.ticketId})`,
      ),
    )
  return { ...summariseEstimates(rows), finalisedVotes: rows.length }
}

export async function getEstimateDistribution(userId: string) {
  const rows = await db
    .select({ value: vote.value, count: count() })
    .from(vote)
    .where(eq(vote.userId, userId))
    .groupBy(vote.value)
  return sortDistribution(rows)
}
