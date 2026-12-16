"use server"

import {
  and,
  desc,
  eq,
  exists,
  inArray,
  isNull,
  ne,
  or,
  sql,
} from "drizzle-orm"
import { refresh } from "next/cache"
import { cookies } from "next/headers"
import { after } from "next/server"

import { HOURS_DECK, MAX_CUSTOM, isCustomValue } from "@/lib/cards"
import { BLIND } from "@/lib/chips"
import { db } from "@/lib/db/client"
import {
  argument,
  pokerTable,
  round,
  roundArgue,
  roundChipLedger,
  roundChipResult,
  roundPenaltyVote,
  tableChipBalance,
  tableParticipant,
  ticket,
  ticketBonusLedger,
  ticketFinalise,
  user,
  userChipProfile,
  vote,
} from "@/lib/db/schema"
import { computeBonuses } from "@/lib/chips-results"
import { settleRound } from "@/lib/chips-settle"
import { publishBotMessage, type BotEvent } from "@/lib/chat/bot"
import { publishChanged } from "@/lib/realtime/server"
import { requireFreshTableUser, requireTableUser } from "@/lib/session"
import type { ActionState } from "@/lib/spaces/actions"
import {
  canAgree,
  summarise,
  type ParticipantRole,
  type RevealPayload,
} from "@/lib/table"
import { canJoinTable, shareCookieName } from "@/lib/tables/access"
import { refundRemovedTickets } from "@/lib/tables/refund"
import { unfinalisedTickets } from "@/lib/tables/unfinalised"
import {
  argumentSchema,
  estimateSchema,
  roundIdSchema,
  ticketIdSchema,
  ticketSchema,
  voteSchema,
  type TicketInput,
} from "@/lib/tables/schemas"

type Ctx = {
  userId: string
  tableId: string
  deck: string[]
  unit: "hours" | "points"
  dealerId: string | null
  announce: (event: BotEvent) => void
  output: { reveal?: RevealPayload }
}

async function onTable(
  slug: string,
  tableId: string,
  dealerOnly: boolean,
  fn: (ctx: Ctx) => Promise<string | void>,
  options: { refresh?: boolean } = {},
): Promise<ActionState & { reveal?: RevealPayload }> {
  const path = `/s/${slug}/t/${tableId}`
  const user = await (dealerOnly ? requireFreshTableUser : requireTableUser)(
    path,
  )
  const token = (await cookies()).get(shareCookieName(tableId))?.value
  const found = await canJoinTable(slug, tableId, user, token)
  if (!found) return { error: "You cannot see this table" }
  if (dealerOnly && found.table.dealerId !== user.id)
    return { error: "Only the dealer can do that" }
  const events: BotEvent[] = []
  const output: Ctx["output"] = {}
  const error = await fn({
    userId: user.id,
    tableId: found.table.id,
    deck: found.space.deck,
    unit: found.space.unit,
    dealerId: found.table.dealerId,
    announce: (event) => events.push(event),
    output,
  })
  if (error) return { error }
  after(async () => {
    await publishChanged(found.table.id)
    for (const event of events) await publishBotMessage(found.table.id, event)
  })
  if (options.refresh !== false) refresh()
  return output
}

const tableTickets = (tableId: string) =>
  db.select({ id: ticket.id }).from(ticket).where(eq(ticket.tableId, tableId))

const belongsToTable = (tableId: string) =>
  or(eq(round.tableId, tableId), inArray(round.ticketId, tableTickets(tableId)))

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

async function lockTable(tx: Transaction, tableId: string) {
  await tx
    .select({ id: pokerTable.id })
    .from(pokerTable)
    .where(eq(pokerTable.id, tableId))
    .for("update")
}

async function latestRound(tx: Transaction, tableId: string) {
  const [latest] = await tx
    .select({
      id: round.id,
      tableId: round.tableId,
      ticketId: round.ticketId,
      status: round.status,
    })
    .from(round)
    .where(belongsToTable(tableId))
    .orderBy(desc(round.createdAt), desc(round.n))
    .limit(1)
  return latest
}

async function findRound(roundId: string, tableId: string) {
  const [found] = await db
    .select({ id: round.id, ticketId: round.ticketId, status: round.status })
    .from(round)
    .where(and(eq(round.id, roundId), belongsToTable(tableId)))
    .limit(1)
  return found
}

const invalid = (r: { error: { issues: { message: string }[] } }) =>
  r.error.issues[0].message

export async function addTicket(
  slug: string,
  tableId: string,
  input: TicketInput,
) {
  return onTable(slug, tableId, true, async (ctx) => {
    const parsed = ticketSchema.safeParse(input)
    if (!parsed.success) return invalid(parsed)
    await db.insert(ticket).values({
      ...parsed.data,
      tableId: ctx.tableId,
      order: sql`(select coalesce(max(${ticket.order}), 0) + 1 from ${ticket} where ${ticket.tableId} = ${ctx.tableId})`,
    })
  })
}

export async function editTicket(
  slug: string,
  tableId: string,
  ticketId: string,
  input: TicketInput,
) {
  return onTable(slug, tableId, true, async (ctx) => {
    const parsed = ticketSchema.safeParse(input)
    if (!parsed.success) return invalid(parsed)
    if (!ticketIdSchema.safeParse(ticketId).success) return "Unknown ticket"
    const {
      title,
      description = null,
      jiraKey = null,
      url = null,
    } = parsed.data
    const changed = await db
      .update(ticket)
      .set({ title, description, jiraKey, url })
      .where(and(eq(ticket.id, ticketId), eq(ticket.tableId, ctx.tableId)))
      .returning({ id: ticket.id })
    if (!changed.length) return "That ticket is no longer here"
  })
}

export async function removeTicket(
  slug: string,
  tableId: string,
  ticketId: string,
) {
  return onTable(slug, tableId, true, async (ctx) => {
    if (!ticketIdSchema.safeParse(ticketId).success) return "Unknown ticket"
    const target = and(eq(ticket.id, ticketId), eq(ticket.tableId, ctx.tableId))
    await db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      await refundRemovedTickets(
        tx,
        ctx.tableId,
        ctx.dealerId,
        and(target, unfinalisedTickets(ctx.tableId)),
      )
      await tx.delete(ticket).where(target)
    })
  })
}

export async function clearTickets(slug: string, tableId: string) {
  return onTable(slug, tableId, true, async (ctx) => {
    try {
      await db.transaction(async (tx) => {
        await lockTable(tx, ctx.tableId)
        await refundRemovedTickets(
          tx,
          ctx.tableId,
          ctx.dealerId,
          unfinalisedTickets(ctx.tableId),
        )
        await tx.delete(ticket).where(unfinalisedTickets(ctx.tableId))
      })
    } catch {
      return "Could not clear tickets. Try again"
    }
  })
}

export async function startRound(
  slug: string,
  tableId: string,
  ticketId: string,
) {
  return onTable(slug, tableId, true, async (ctx) => {
    if (!ticketIdSchema.safeParse(ticketId).success) return "Unknown ticket"
    const [found] = await db
      .select({ id: ticket.id, title: ticket.title })
      .from(ticket)
      .where(and(eq(ticket.id, ticketId), eq(ticket.tableId, ctx.tableId)))
    if (!found) return "That ticket is no longer here"
    const error = await db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const latest = await latestRound(tx, ctx.tableId)
      if (latest?.ticketId === ticketId && latest.status === "voting")
        return "A round just started, try again"
      const started = await tx
        .insert(round)
        .values({
          ticketId,
          n: sql`(select coalesce(max(${round.n}), 0) + 1 from ${round} where ${round.ticketId} = ${ticketId})`,
          createdAt: sql`clock_timestamp()`,
        })
        .onConflictDoNothing()
        .returning({ id: round.id })
      if (!started.length) return "A round just started, try again"
    })
    if (error) return error
    ctx.announce({ type: "roundStarted", ticket: found.title })
  })
}

export async function advanceTicket(
  slug: string,
  tableId: string,
  roundId: string,
) {
  return onTable(slug, tableId, true, async (ctx) => {
    if (!roundIdSchema.safeParse(roundId).success) return "Unknown round"
    let nextTitle: string | undefined
    const error = await db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const latest = await latestRound(tx, ctx.tableId)
      if (latest?.id !== roundId || !latest.ticketId)
        return "The round changed. Refresh and try again"
      const tickets = await tx
        .select({ id: ticket.id, title: ticket.title })
        .from(ticket)
        .where(eq(ticket.tableId, ctx.tableId))
        .orderBy(ticket.order, ticket.id)
      const currentIndex = tickets.findIndex(
        (item) => item.id === latest.ticketId,
      )
      const next = currentIndex < 0 ? undefined : tickets[currentIndex + 1]
      if (!next) return "There are no more tickets"
      nextTitle = next.title
      await tx.insert(round).values({
        ticketId: next.id,
        n: sql`(select coalesce(max(${round.n}), 0) + 1 from ${round} where ${round.ticketId} = ${next.id})`,
        createdAt: sql`clock_timestamp()`,
      })
    })
    if (error) return error
    ctx.announce({ type: "roundStarted", ticket: nextTitle })
  })
}

export async function startFreeRound(
  slug: string,
  tableId: string,
  roundId: string,
) {
  return onTable(slug, tableId, true, async (ctx) => {
    if (!roundIdSchema.safeParse(roundId).success) return "Unknown round"
    const error = await db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const latest = await latestRound(tx, ctx.tableId)
      if (
        latest?.id !== roundId ||
        latest.tableId !== ctx.tableId ||
        latest.status === "voting"
      )
        return "The round changed. Refresh and try again"
      await tx.insert(round).values({
        tableId: ctx.tableId,
        n: sql`(select coalesce(max(${round.n}), 0) + 1 from ${round} where ${round.tableId} = ${ctx.tableId})`,
        createdAt: sql`clock_timestamp()`,
      })
    })
    if (error) return error
    ctx.announce({ type: "roundStarted" })
  })
}

export async function startOpenRound(slug: string, tableId: string) {
  return onTable(slug, tableId, true, async (ctx) => {
    const error = await db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const latest = await latestRound(tx, ctx.tableId)
      if (latest) return "A round already started. Refresh and try again"
      await tx.insert(round).values({
        tableId: ctx.tableId,
        n: 1,
        createdAt: sql`clock_timestamp()`,
      })
    })
    if (error) return error
    ctx.announce({ type: "roundStarted" })
  })
}

export async function castVote(
  slug: string,
  tableId: string,
  input: { roundId: string | null; value: string; confidence?: number },
) {
  return onTable(slug, tableId, false, async (ctx) => {
    const parsed = voteSchema.safeParse(input)
    if (!parsed.success) return invalid(parsed)
    const { value, confidence = null } = parsed.data
    if (
      !ctx.deck.includes(value) &&
      !(
        ctx.unit === "hours" &&
        (HOURS_DECK.includes(value) || isCustomValue(value))
      )
    )
      return `Choose a card from the deck or enter custom hours up to ${MAX_CUSTOM}`
    return db.transaction(async (tx) => {
      let roundId = parsed.data.roundId
      await lockTable(tx, ctx.tableId)
      const latest = await latestRound(tx, ctx.tableId)
      if (roundId && latest?.id !== roundId)
        return "The round changed. Refresh and try again"
      if (!roundId) {
        if (latest && latest.tableId !== ctx.tableId)
          return "The round changed. Refresh and try again"
        if (latest?.status === "voting") {
          roundId = latest.id
        } else {
          const [created] = await tx
            .insert(round)
            .values({
              tableId: ctx.tableId,
              n: sql`(select coalesce(max(${round.n}), 0) + 1 from ${round} where ${round.tableId} = ${ctx.tableId})`,
              createdAt: sql`clock_timestamp()`,
            })
            .returning({ id: round.id })
          roundId = created.id
        }
      }
      const [open] = await tx
        .select({ id: round.id })
        .from(round)
        .where(
          and(
            eq(round.id, roundId),
            eq(round.status, "voting"),
            belongsToTable(ctx.tableId),
          ),
        )
        .for("share")
      if (!open) return "Voting has closed for this round"
      await tx
        .insert(vote)
        .values({ roundId, userId: ctx.userId, value, confidence })
        .onConflictDoUpdate({
          target: [vote.roundId, vote.userId],
          set: { value, confidence },
        })
      const [existingLedger] = await tx
        .select({ blind: roundChipLedger.blind })
        .from(roundChipLedger)
        .where(
          and(
            eq(roundChipLedger.roundId, roundId),
            eq(roundChipLedger.userId, ctx.userId),
          ),
        )
      if (!existingLedger) {
        await tx
          .insert(roundChipLedger)
          .values({ roundId, userId: ctx.userId, blind: BLIND, winnings: 0 })
        await tx
          .insert(tableChipBalance)
          .values({
            tableId: ctx.tableId,
            userId: ctx.userId,
            balance: 1000 - BLIND,
          })
          .onConflictDoUpdate({
            target: [tableChipBalance.tableId, tableChipBalance.userId],
            set: { balance: sql`${tableChipBalance.balance} - ${BLIND}` },
          })
      }
    })
  })
}

export async function clearVotes(
  slug: string,
  tableId: string,
  roundId: string,
) {
  return onTable(slug, tableId, true, async (ctx) => {
    if (!roundIdSchema.safeParse(roundId).success) return "Unknown round"
    const error = await db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const latest = await latestRound(tx, ctx.tableId)
      if (latest?.id !== roundId)
        return "The round changed. Refresh and try again"
      const [open] = await tx
        .select({ id: round.id })
        .from(round)
        .where(
          and(
            eq(round.id, roundId),
            eq(round.status, "voting"),
            belongsToTable(ctx.tableId),
          ),
        )
        .for("update")
      if (!open) return "Voting has closed for this round"
      await tx.delete(vote).where(eq(vote.roundId, roundId))
    })
    if (error) return error
    ctx.announce({ type: "votesCleared" })
  })
}

async function moveRound(
  slug: string,
  tableId: string,
  roundId: string,
  from: "voting" | "revealed",
  to: "revealed" | "arguing",
) {
  return onTable(slug, tableId, true, async (ctx) => {
    if (!roundIdSchema.safeParse(roundId).success) return "Unknown round"
    const error = await db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      if ((await latestRound(tx, ctx.tableId))?.id !== roundId)
        return "The round changed. Refresh and try again"
      const moved = await tx
        .update(round)
        .set(
          to === "revealed"
            ? { status: to, revealedAt: new Date() }
            : { status: to },
        )
        .where(
          and(
            eq(round.id, roundId),
            eq(round.status, from),
            belongsToTable(ctx.tableId),
            from === "voting"
              ? exists(db.select().from(vote).where(eq(vote.roundId, round.id)))
              : undefined,
          ),
        )
        .returning({ id: round.id })
      if (!moved.length)
        return from === "voting"
          ? "Nothing to reveal yet"
          : "Reveal the cards first"
    })
    if (error) return error
    if (to === "arguing") return ctx.announce({ type: "argueStarted" })
    const rows = await db
      .select({ userId: vote.userId, value: vote.value })
      .from(vote)
      .where(eq(vote.roundId, roundId))
    const { maxValue, minValue } = summarise(
      Object.fromEntries(rows.map((row) => [row.userId, row.value])),
      ctx.deck,
    )
    ctx.announce({ type: "revealed", max: maxValue, min: minValue })
  })
}

export async function revealRound(
  slug: string,
  tableId: string,
  roundId: string,
) {
  return onTable(
    slug,
    tableId,
    true,
    async (ctx) => {
      if (!roundIdSchema.safeParse(roundId).success) return "Unknown round"
      const latestId = db
        .select({ id: round.id })
        .from(round)
        .where(belongsToTable(ctx.tableId))
        .orderBy(desc(round.createdAt), desc(round.n))
        .limit(1)
      return db.transaction(async (tx) => {
        const [, moved] = await Promise.all([
          lockTable(tx, ctx.tableId),
          tx
            .update(round)
            .set({ status: "revealed", revealedAt: new Date() })
            .where(
              and(
                eq(round.id, roundId),
                eq(round.id, latestId),
                eq(round.status, "voting"),
                belongsToTable(ctx.tableId),
                exists(
                  db.select().from(vote).where(eq(vote.roundId, round.id)),
                ),
              ),
            )
            .returning({ id: round.id }),
        ])
        if (!moved.length)
          return (await latestRound(tx, ctx.tableId))?.id !== roundId
            ? "The round changed. Refresh and try again"
            : "Nothing to reveal yet"

        const [[existing], roundVotes, participants, ledger, voters] =
          await Promise.all([
            tx
              .select({ roundId: roundChipResult.roundId })
              .from(roundChipResult)
              .where(eq(roundChipResult.roundId, roundId)),
            tx
              .select({
                userId: vote.userId,
                value: vote.value,
                confidence: vote.confidence,
              })
              .from(vote)
              .where(eq(vote.roundId, roundId)),
            tx
              .select({
                userId: tableParticipant.userId,
                tableRole: tableParticipant.tableRole,
              })
              .from(tableParticipant)
              .where(eq(tableParticipant.tableId, ctx.tableId)),
            tx
              .select({
                userId: roundChipLedger.userId,
                blind: roundChipLedger.blind,
                winnings: roundChipLedger.winnings,
              })
              .from(roundChipLedger)
              .where(eq(roundChipLedger.roundId, roundId)),
            tx
              .select({
                id: user.id,
                name: user.name,
                isAnonymous: user.isAnonymous,
              })
              .from(user)
              .where(
                inArray(
                  user.id,
                  db
                    .select({ id: vote.userId })
                    .from(vote)
                    .where(eq(vote.roundId, roundId)),
                ),
              ),
          ])

        const reveal: RevealPayload = {
          roundId,
          votes: roundVotes,
          chipLedger: ledger,
          chipBalances: {},
        }
        ctx.output.reveal = reveal
        if (existing) return

        const settled = settleRound({
          votes: Object.fromEntries(roundVotes.map((v) => [v.userId, v.value])),
          roles: Object.fromEntries(
            participants
              .filter((p) => p.tableRole !== null)
              .map((p) => [p.userId, p.tableRole as ParticipantRole]),
          ),
          ledger,
          loggedInIds: new Set(
            voters.filter((u) => !u.isAnonymous).map((u) => u.id),
          ),
        })
        const { result } = settled
        reveal.chipLedger = settled.ledger
        const balanceCols = {
          userId: tableChipBalance.userId,
          balance: tableChipBalance.balance,
        }

        const writes: PromiseLike<unknown>[] = [
          tx.insert(roundChipResult).values({
            roundId,
            pot: result.pot,
            refunded: result.refunded,
            dealerTopUp: result.dealerTopUp,
          }),
        ]
        const changed = settled.ledger.filter(
          (row, i) => row.winnings !== ledger[i].winnings,
        )
        if (changed.length)
          writes.push(
            tx
              .update(roundChipLedger)
              .set({
                winnings: sql`case ${roundChipLedger.userId} ${sql.join(
                  changed.map(
                    (row) =>
                      sql`when ${row.userId} then ${row.winnings}::integer`,
                  ),
                  sql` `,
                )} else ${roundChipLedger.winnings} end`,
              })
              .where(
                and(
                  eq(roundChipLedger.roundId, roundId),
                  inArray(
                    roundChipLedger.userId,
                    changed.map((row) => row.userId),
                  ),
                ),
              ),
          )
        if (settled.balanceDeltas.length)
          writes.push(
            tx
              .update(tableChipBalance)
              .set({
                balance: sql`${tableChipBalance.balance} + case ${tableChipBalance.userId} ${sql.join(
                  settled.balanceDeltas.map(
                    (d) => sql`when ${d.userId} then ${d.amount}::integer`,
                  ),
                  sql` `,
                )} else 0 end`,
              })
              .where(
                and(
                  eq(tableChipBalance.tableId, ctx.tableId),
                  inArray(
                    tableChipBalance.userId,
                    settled.balanceDeltas.map((d) => d.userId),
                  ),
                ),
              )
              .returning(balanceCols)
              .then((rows) => {
                for (const row of rows)
                  reveal.chipBalances[row.userId] = row.balance
              }),
          )
        if (result.dealerTopUp > 0 && ctx.dealerId)
          writes.push(
            tx
              .insert(tableChipBalance)
              .values({
                tableId: ctx.tableId,
                userId: ctx.dealerId,
                balance: 1000 - result.dealerTopUp,
              })
              .onConflictDoUpdate({
                target: [tableChipBalance.tableId, tableChipBalance.userId],
                set: {
                  balance: sql`${tableChipBalance.balance} - ${result.dealerTopUp}`,
                },
              })
              .returning(balanceCols)
              .then((rows) => {
                for (const row of rows)
                  reveal.chipBalances[row.userId] = row.balance
              }),
          )
        if (result.dealerTopUp > 0 && ctx.dealerId) {
          const dealerId = ctx.dealerId
          writes.push(
            tx
              .select({ id: user.id })
              .from(user)
              .where(and(eq(user.id, dealerId), eq(user.isAnonymous, false)))
              .then(async ([dealer]) => {
                if (!dealer) return
                await tx
                  .insert(userChipProfile)
                  .values({
                    userId: dealerId,
                    netChips: -result.dealerTopUp,
                    roundsPlayed: 0,
                    roundsWon: 0,
                  })
                  .onConflictDoUpdate({
                    target: userChipProfile.userId,
                    set: {
                      netChips: sql`${userChipProfile.netChips} - ${result.dealerTopUp}`,
                    },
                  })
              }),
          )
        }
        if (settled.profiles.length)
          writes.push(
            tx
              .insert(userChipProfile)
              .values(
                settled.profiles.map((p) => ({
                  userId: p.userId,
                  netChips: p.net,
                  roundsPlayed: 1,
                  roundsWon: p.won ? 1 : 0,
                })),
              )
              .onConflictDoUpdate({
                target: userChipProfile.userId,
                set: {
                  netChips: sql`${userChipProfile.netChips} + excluded.net_chips`,
                  roundsPlayed: sql`${userChipProfile.roundsPlayed} + 1`,
                  roundsWon: sql`${userChipProfile.roundsWon} + excluded.rounds_won`,
                },
              }),
          )
        await Promise.all(writes)

        const names = new Map(voters.map((u) => [u.id, u.name]))
        for (const w of settled.chipsWon)
          ctx.announce({
            type: "chipsWon",
            winner: names.get(w.userId) ?? "Someone",
            chips: w.amount,
          })
      })
    },
    { refresh: false },
  )
}

export async function argueRound(
  slug: string,
  tableId: string,
  roundId: string,
) {
  return moveRound(slug, tableId, roundId, "revealed", "arguing")
}

export async function agreeEstimate(
  slug: string,
  tableId: string,
  input: { roundId: string; value: string },
) {
  return onTable(slug, tableId, true, async (ctx) => {
    const parsed = estimateSchema.safeParse(input)
    if (!parsed.success) return invalid(parsed)
    const found = await findRound(parsed.data.roundId, ctx.tableId)
    if (!found) return "That round is no longer here"
    if (!found.ticketId) return "There is no ticket to save this estimate to"
    if (!canAgree(found.status, parsed.data.value, ctx.deck))
      return "Reveal the cards and pick a number card first"
    await db
      .update(ticket)
      .set({ finalEstimate: parsed.data.value })
      .where(eq(ticket.id, found.ticketId))
    ctx.announce({
      type: "agreed",
      estimate: parsed.data.value,
      unit: ctx.unit,
    })
  })
}

export async function addArgument(
  slug: string,
  tableId: string,
  input: { roundId: string; body: string },
) {
  return onTable(slug, tableId, false, async (ctx) => {
    const parsed = argumentSchema.safeParse(input)
    if (!parsed.success) return invalid(parsed)
    const found = await findRound(parsed.data.roundId, ctx.tableId)
    if (!found) return "That round is no longer here"
    if (found.status === "voting") return "Arguments open after the reveal"
    await db.insert(argument).values({
      roundId: found.id,
      userId: ctx.userId,
      body: parsed.data.body,
    })
  })
}

export async function setParticipantRole(
  slug: string,
  tableId: string,
  role: ParticipantRole | null,
): Promise<ActionState> {
  return onTable(slug, tableId, false, async (ctx) => {
    await db
      .insert(tableParticipant)
      .values({ tableId: ctx.tableId, userId: ctx.userId, tableRole: role })
      .onConflictDoUpdate({
        target: [tableParticipant.tableId, tableParticipant.userId],
        set: { tableRole: role },
      })
    after(() => refresh())
  })
}

export async function submitArgue(
  slug: string,
  tableId: string,
  value: string,
): Promise<ActionState> {
  return onTable(slug, tableId, false, async (ctx) => {
    return db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const latest = await latestRound(tx, ctx.tableId)
      if (!latest || latest.status !== "arguing")
        return "Argue phase is not open"
      const [existing] = await tx
        .select({ closedAt: roundArgue.closedAt })
        .from(roundArgue)
        .where(
          and(
            eq(roundArgue.roundId, latest.id),
            eq(roundArgue.userId, ctx.userId),
          ),
        )
        .limit(1)
      if (existing?.closedAt) return "Argue phase has closed"
      if (
        value !== "stay" &&
        !ctx.deck.includes(value) &&
        !(
          ctx.unit === "hours" &&
          (HOURS_DECK.includes(value) || isCustomValue(value))
        )
      )
        return `Choose a card from the deck or enter custom hours up to ${MAX_CUSTOM}`
      if (value === "stay") return
      await tx
        .insert(roundArgue)
        .values({ roundId: latest.id, userId: ctx.userId, value })
        .onConflictDoUpdate({
          target: [roundArgue.roundId, roundArgue.userId],
          set: { value },
        })
    })
  })
}

export async function closeArgue(
  slug: string,
  tableId: string,
  roundId: string,
): Promise<ActionState> {
  return onTable(slug, tableId, true, async (ctx) => {
    if (!roundIdSchema.safeParse(roundId).success) return "Unknown round"
    return db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const latest = await latestRound(tx, ctx.tableId)
      if (latest?.id !== roundId || latest.status !== "arguing")
        return "The round changed. Refresh and try again"
      const now = new Date()
      await tx
        .update(roundArgue)
        .set({ closedAt: now })
        .where(
          and(eq(roundArgue.roundId, roundId), isNull(roundArgue.closedAt)),
        )
    })
  })
}

export async function submitPenaltyVote(
  slug: string,
  tableId: string,
  roundId: string,
  penaltyVote: "deduct" | "keep",
): Promise<ActionState> {
  return onTable(slug, tableId, false, async (ctx) => {
    if (!roundIdSchema.safeParse(roundId).success) return "Unknown round"
    return db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const found = await findRound(roundId, ctx.tableId)
      if (!found || found.status === "voting") return "Reveal the cards first"
      await tx
        .insert(roundPenaltyVote)
        .values({ roundId, userId: ctx.userId, vote: penaltyVote })
        .onConflictDoUpdate({
          target: [roundPenaltyVote.roundId, roundPenaltyVote.userId],
          set: { vote: penaltyVote },
        })
      const allVotes = await tx
        .select({
          userId: roundPenaltyVote.userId,
          vote: roundPenaltyVote.vote,
        })
        .from(roundPenaltyVote)
        .where(eq(roundPenaltyVote.roundId, roundId))
      const participants = await tx
        .select({ userId: tableParticipant.userId })
        .from(tableParticipant)
        .where(eq(tableParticipant.tableId, ctx.tableId))
      const eligible = participants.filter((p) => p.userId !== ctx.tableId)
      if (allVotes.length < eligible.length) return
      const unanimous = allVotes.every((v) => v.vote === "deduct")
      if (!unanimous) {
        ctx.announce({ type: "penaltyVote", outcome: "failed" })
        return
      }
      const roundVotes = await tx
        .select({ userId: vote.userId, value: vote.value })
        .from(vote)
        .where(eq(vote.roundId, roundId))
      const numeric = roundVotes
        .map((v) => ({ userId: v.userId, n: Number(v.value) }))
        .filter(({ n }) => Number.isFinite(n) && n > 0)
      if (!numeric.length) return
      const min = Math.min(...numeric.map(({ n }) => n))
      const lowest = numeric.filter(({ n }) => n === min)
      if (lowest.length !== 1) return
      const targetId = lowest[0].userId
      await tx
        .insert(tableChipBalance)
        .values({ tableId: ctx.tableId, userId: targetId, balance: 999 })
        .onConflictDoUpdate({
          target: [tableChipBalance.tableId, tableChipBalance.userId],
          set: { balance: sql`greatest(${tableChipBalance.balance} - 1, 0)` },
        })
      const [targetUser] = await tx
        .select({ name: user.name })
        .from(user)
        .where(eq(user.id, targetId))
      ctx.announce({
        type: "penaltyVote",
        outcome: "passed",
        target: targetUser?.name ?? targetId,
      })
    })
  })
}

export async function finaliseTicket(
  slug: string,
  tableId: string,
  ticketId: string,
  finalValue: string,
): Promise<ActionState> {
  return onTable(slug, tableId, true, async (ctx) => {
    if (!ticketIdSchema.safeParse(ticketId).success) return "Unknown ticket"
    if (
      !Number.isFinite(Number(finalValue)) ||
      Number(finalValue) <= 0 ||
      (!ctx.deck.includes(finalValue) && Number(finalValue) > 999)
    )
      return "Pick a numeric card to finalise"
    return db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      const [existing] = await tx
        .select({ ticketId: ticketFinalise.ticketId })
        .from(ticketFinalise)
        .where(eq(ticketFinalise.ticketId, ticketId))
        .limit(1)
      if (existing) return
      const [latest] = await tx
        .select({ id: round.id })
        .from(round)
        .innerJoin(ticket, eq(ticket.id, round.ticketId))
        .where(
          and(
            eq(ticket.id, ticketId),
            eq(ticket.tableId, ctx.tableId),
            ne(round.status, "voting"),
          ),
        )
        .orderBy(desc(round.createdAt), desc(round.n))
        .limit(1)
      if (!latest) return "No revealed round for this ticket"
      const rows = await tx
        .select({
          userId: vote.userId,
          voteValue: vote.value,
          argueValue: roundArgue.value,
        })
        .from(vote)
        .leftJoin(
          roundArgue,
          and(
            eq(roundArgue.roundId, latest.id),
            eq(roundArgue.userId, vote.userId),
          ),
        )
        .where(eq(vote.roundId, latest.id))
      const votes = Object.fromEntries(rows.map((r) => [r.userId, r.voteValue]))
      const arguedPoints = Object.fromEntries(
        rows
          .filter((r) => r.argueValue != null)
          .map((r) => [r.userId, r.argueValue!]),
      )
      const { mean = 0 } = summarise(votes, ctx.deck)
      const bonuses = computeBonuses(
        votes,
        arguedPoints,
        finalValue,
        ctx.deck,
        mean,
      )
      await tx.insert(ticketFinalise).values({
        ticketId,
        finalValue,
        finalisedAt: new Date(),
        finalisedBy: ctx.userId,
      })
      await tx
        .update(ticket)
        .set({ finalEstimate: finalValue })
        .where(eq(ticket.id, ticketId))
      const earners = bonuses.filter((b) => b.bonus > 0)
      if (earners.length) {
        await tx
          .insert(ticketBonusLedger)
          .values(
            earners.map((b) => ({
              ticketId,
              userId: b.userId,
              bonus: b.bonus,
            })),
          )
          .onConflictDoNothing()
        for (const b of earners) {
          await tx
            .insert(tableChipBalance)
            .values({
              tableId: ctx.tableId,
              userId: b.userId,
              balance: 1000 + b.bonus,
            })
            .onConflictDoUpdate({
              target: [tableChipBalance.tableId, tableChipBalance.userId],
              set: { balance: sql`${tableChipBalance.balance} + ${b.bonus}` },
            })
        }
        const bonusIds = earners.map((b) => b.userId)
        const loggedIn = await tx
          .select({ id: user.id })
          .from(user)
          .where(and(inArray(user.id, bonusIds), eq(user.isAnonymous, false)))
        for (const u of loggedIn) {
          const bonus = earners.find((b) => b.userId === u.id)!.bonus
          await tx
            .insert(userChipProfile)
            .values({
              userId: u.id,
              netChips: bonus,
              roundsPlayed: 0,
              roundsWon: 0,
            })
            .onConflictDoUpdate({
              target: userChipProfile.userId,
              set: { netChips: sql`${userChipProfile.netChips} + ${bonus}` },
            })
        }
      }
    })
  })
}
