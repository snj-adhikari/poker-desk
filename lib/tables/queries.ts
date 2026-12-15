import "server-only"

import { and, asc, desc, eq, ne, or } from "drizzle-orm"

import { db } from "@/lib/db/client"
import {
  argument,
  round,
  roundArgue,
  roundChipLedger,
  roundPenaltyVote,
  tableChipBalance,
  tableParticipant,
  ticket,
  ticketFinalise,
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
  const [[latest], participants, balances] = await Promise.all([
    db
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
      .limit(1),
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
      argues: {},
      argueClosedAt: null,
      penaltyVotes: {},
      finalise: null,
    }

  const [votes, previous, args, ledger, argueRows, penaltyRows, finaliseRow] =
    await Promise.all([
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
        .select({
          id: argument.id,
          userId: argument.userId,
          body: argument.body,
        })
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
      db
        .select({
          userId: roundArgue.userId,
          value: roundArgue.value,
          closedAt: roundArgue.closedAt,
        })
        .from(roundArgue)
        .where(eq(roundArgue.roundId, latest.id)),
      db
        .select({
          userId: roundPenaltyVote.userId,
          vote: roundPenaltyVote.vote,
        })
        .from(roundPenaltyVote)
        .where(eq(roundPenaltyVote.roundId, latest.id)),
      latest.ticketId
        ? db
            .select({
              value: ticketFinalise.finalValue,
              at: ticketFinalise.finalisedAt,
            })
            .from(ticketFinalise)
            .where(eq(ticketFinalise.ticketId, latest.ticketId))
            .limit(1)
            .then((r) => r[0] ?? null)
        : Promise.resolve(null),
    ])

  const argueClosedAt = argueRows.find((r) => r.closedAt)?.closedAt ?? null

  return {
    ticketId: latest.ticketId,
    round: { id: latest.id, n: latest.n, status: latest.status },
    votes: hideVotes(votes, latest.status, viewerId),
    previous,
    arguments: args,
    roles,
    chipBalances,
    chipLedger: ledger,
    argues: Object.fromEntries(argueRows.map((r) => [r.userId, r.value])),
    argueClosedAt,
    penaltyVotes: Object.fromEntries(
      penaltyRows.map((r) => [r.userId, r.vote as "deduct" | "keep"]),
    ),
    finalise: finaliseRow,
  }
}
