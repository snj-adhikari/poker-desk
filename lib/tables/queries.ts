import "server-only"

import { and, asc, desc, eq, ne } from "drizzle-orm"

import { db } from "@/lib/db/client"
import { argument, round, ticket, vote } from "@/lib/db/schema"
import { hideVotes, type TablePlay } from "@/lib/table"

const voteFields = {
  userId: vote.userId,
  value: vote.value,
  confidence: vote.confidence,
}

export async function getTablePlay(
  tableId: string,
  viewerId: string,
  tickets: { id: string; finalEstimate: string | null }[],
): Promise<TablePlay> {
  const [latest] = await db
    .select({
      id: round.id,
      ticketId: round.ticketId,
      n: round.n,
      status: round.status,
    })
    .from(round)
    .innerJoin(ticket, eq(ticket.id, round.ticketId))
    .where(eq(ticket.tableId, tableId))
    .orderBy(desc(round.createdAt), desc(round.n))
    .limit(1)

  if (!latest)
    return {
      ticketId:
        (tickets.find((t) => !t.finalEstimate) ?? tickets[0])?.id ?? null,
      round: null,
      votes: [],
      previous: [],
      arguments: [],
    }

  const [votes, previous, args] = await Promise.all([
    db.select(voteFields).from(vote).where(eq(vote.roundId, latest.id)),
    db
      .select(voteFields)
      .from(vote)
      .innerJoin(round, eq(round.id, vote.roundId))
      .where(
        and(
          eq(round.ticketId, latest.ticketId),
          eq(round.n, latest.n - 1),
          ne(round.status, "voting"),
        ),
      ),
    db
      .select({ id: argument.id, userId: argument.userId, body: argument.body })
      .from(argument)
      .where(eq(argument.roundId, latest.id))
      .orderBy(asc(argument.createdAt)),
  ])

  return {
    ticketId: latest.ticketId,
    round: { id: latest.id, n: latest.n, status: latest.status },
    votes: hideVotes(votes, latest.status, viewerId),
    previous,
    arguments: args,
  }
}
