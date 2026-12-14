import "server-only"

import { and, asc, desc, eq, ne, or } from "drizzle-orm"

import { db } from "@/lib/db/client"
import {
  argument,
  round,
  roundChipLedger,
  tableChipBalance,
  tableParticipant,
  ticket,
  vote,
} from "@/lib/db/schema"
import { hideVotes, type ParticipantRole, type TablePlay } from "@/lib/table"

const voteFields = {
  userId: vote.userId,
  value: vote.value,
  confidence: vote.confidence,
}

export async function getTablePlay(
  tableId: string,
  viewerId: string,
): Promise<TablePlay> {
  const [latest] = await db
    .select({
      id: round.id,
      ticketId: round.ticketId,
      n: round.n,
      status: round.status,
    })
    .from(round)
    .leftJoin(ticket, eq(ticket.id, round.ticketId))
    .where(or(eq(ticket.tableId, tableId), eq(round.tableId, tableId)))
    .orderBy(desc(round.createdAt), desc(round.n))
    .limit(1)

  const [participants, balances] = await Promise.all([
    db
      .select({
        userId: tableParticipant.userId,
        tableRole: tableParticipant.tableRole,
      })
      .from(tableParticipant)
      .where(eq(tableParticipant.tableId, tableId)),
    db
      .select({
        userId: tableChipBalance.userId,
        balance: tableChipBalance.balance,
      })
      .from(tableChipBalance)
      .where(eq(tableChipBalance.tableId, tableId)),
  ])

  const roles = Object.fromEntries(
    participants
      .filter((p) => p.tableRole !== null)
      .map((p) => [p.userId, p.tableRole as ParticipantRole]),
  )
  const chipBalances = Object.fromEntries(
    balances.map((b) => [b.userId, b.balance]),
  )

  if (!latest)
    return {
      ticketId: null,
      round: null,
      votes: [],
      previous: [],
      arguments: [],
      roles,
      chipBalances,
      chipLedger: [],
    }

  const [votes, previous, args, ledger] = await Promise.all([
    db.select(voteFields).from(vote).where(eq(vote.roundId, latest.id)),
    db
      .select(voteFields)
      .from(vote)
      .innerJoin(round, eq(round.id, vote.roundId))
      .where(
        and(
          latest.ticketId
            ? eq(round.ticketId, latest.ticketId)
            : eq(round.tableId, tableId),
          eq(round.n, latest.n - 1),
          ne(round.status, "voting"),
        ),
      ),
    db
      .select({ id: argument.id, userId: argument.userId, body: argument.body })
      .from(argument)
      .where(eq(argument.roundId, latest.id))
      .orderBy(asc(argument.createdAt)),
    db
      .select({
        userId: roundChipLedger.userId,
        blind: roundChipLedger.blind,
        winnings: roundChipLedger.winnings,
      })
      .from(roundChipLedger)
      .where(eq(roundChipLedger.roundId, latest.id)),
  ])

  return {
    ticketId: latest.ticketId,
    round: { id: latest.id, n: latest.n, status: latest.status },
    votes: hideVotes(votes, latest.status, viewerId),
    previous,
    arguments: args,
    roles,
    chipBalances,
    chipLedger: ledger,
  }
}
