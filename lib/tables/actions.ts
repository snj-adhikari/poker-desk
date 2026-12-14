"use server"

import { and, desc, eq, exists, inArray, or, sql } from "drizzle-orm"
import { refresh } from "next/cache"
import { cookies } from "next/headers"
import { after } from "next/server"

import { HOURS_DECK, MAX_CUSTOM, isCustomValue } from "@/lib/cards"
import { BLIND, computeChipResult } from "@/lib/chips"
import { db } from "@/lib/db/client"
import {
  argument,
  pokerTable,
  round,
  roundChipLedger,
  roundChipResult,
  tableChipBalance,
  tableParticipant,
  ticket,
  user,
  userChipProfile,
  vote,
} from "@/lib/db/schema"
import { publishBotMessage, type BotEvent } from "@/lib/chat/bot"
import { publishChanged } from "@/lib/realtime/server"
import { requireTableUser } from "@/lib/session"
import type { ActionState } from "@/lib/spaces/actions"
import { canAgree, summarise, type ParticipantRole } from "@/lib/table"
import { canJoinTable, shareCookieName } from "@/lib/tables/access"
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
}

async function onTable(
  slug: string,
  tableId: string,
  dealerOnly: boolean,
  fn: (ctx: Ctx) => Promise<string | void>,
): Promise<ActionState> {
  const user = await requireTableUser(`/s/${slug}/t/${tableId}`)
  const token = (await cookies()).get(shareCookieName(tableId))?.value
  const found = await canJoinTable(slug, tableId, user, token)
  if (!found) return { error: "You cannot see this table" }
  if (dealerOnly && found.table.dealerId !== user.id)
    return { error: "Only the dealer can do that" }
  const events: BotEvent[] = []
  const error = await fn({
    userId: user.id,
    tableId: found.table.id,
    deck: found.space.deck,
    unit: found.space.unit,
    dealerId: found.table.dealerId,
    announce: (event) => events.push(event),
  })
  if (error) return { error }
  after(async () => {
    await publishChanged(found.table.id)
    for (const event of events) await publishBotMessage(found.table.id, event)
  })
  refresh()
  return {}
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
    await db
      .delete(ticket)
      .where(and(eq(ticket.id, ticketId), eq(ticket.tableId, ctx.tableId)))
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
  return onTable(slug, tableId, true, async (ctx) => {
    if (!roundIdSchema.safeParse(roundId).success) return "Unknown round"
    return db.transaction(async (tx) => {
      await lockTable(tx, ctx.tableId)
      if ((await latestRound(tx, ctx.tableId))?.id !== roundId)
        return "The round changed. Refresh and try again"
      const moved = await tx
        .update(round)
        .set({ status: "revealed", revealedAt: new Date() })
        .where(
          and(
            eq(round.id, roundId),
            eq(round.status, "voting"),
            belongsToTable(ctx.tableId),
            exists(db.select().from(vote).where(eq(vote.roundId, round.id))),
          ),
        )
        .returning({ id: round.id })
      if (!moved.length) return "Nothing to reveal yet"

      const [existing] = await tx
        .select({ roundId: roundChipResult.roundId })
        .from(roundChipResult)
        .where(eq(roundChipResult.roundId, roundId))
      if (existing) return

      const [roundVotes, participants] = await Promise.all([
        tx
          .select({ userId: vote.userId, value: vote.value })
          .from(vote)
          .where(eq(vote.roundId, roundId)),
        tx
          .select({
            userId: tableParticipant.userId,
            tableRole: tableParticipant.tableRole,
          })
          .from(tableParticipant)
          .where(eq(tableParticipant.tableId, ctx.tableId)),
      ])

      const voteMap = Object.fromEntries(
        roundVotes.map((v) => [v.userId, v.value]),
      )
      const roleMap = Object.fromEntries(
        participants
          .filter((p) => p.tableRole !== null)
          .map((p) => [p.userId, p.tableRole as ParticipantRole]),
      )

      const result = computeChipResult(voteMap, roleMap)

      await tx.insert(roundChipResult).values({
        roundId,
        pot: result.pot,
        refunded: result.refunded,
        dealerTopUp: result.dealerTopUp,
      })

      if (result.refunded) {
        const payers = await tx
          .select({
            userId: roundChipLedger.userId,
            blind: roundChipLedger.blind,
          })
          .from(roundChipLedger)
          .where(eq(roundChipLedger.roundId, roundId))
        for (const payer of payers) {
          if (payer.blind <= 0) continue
          await tx
            .update(roundChipLedger)
            .set({ winnings: payer.blind })
            .where(
              and(
                eq(roundChipLedger.roundId, roundId),
                eq(roundChipLedger.userId, payer.userId),
              ),
            )
          await tx
            .update(tableChipBalance)
            .set({ balance: sql`${tableChipBalance.balance} + ${payer.blind}` })
            .where(
              and(
                eq(tableChipBalance.tableId, ctx.tableId),
                eq(tableChipBalance.userId, payer.userId),
              ),
            )
        }
        return
      }

      for (const winner of result.winners) {
        await tx
          .update(roundChipLedger)
          .set({ winnings: winner.amount })
          .where(
            and(
              eq(roundChipLedger.roundId, roundId),
              eq(roundChipLedger.userId, winner.userId),
            ),
          )
        await tx
          .update(tableChipBalance)
          .set({ balance: sql`${tableChipBalance.balance} + ${winner.amount}` })
          .where(
            and(
              eq(tableChipBalance.tableId, ctx.tableId),
              eq(tableChipBalance.userId, winner.userId),
            ),
          )
      }

      if (result.dealerTopUp > 0 && ctx.dealerId) {
        await tx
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
      }

      if (result.winners.length) {
        const winnerUsers = await tx
          .select({ id: user.id, name: user.name })
          .from(user)
          .where(
            inArray(
              user.id,
              result.winners.map((w) => w.userId),
            ),
          )
        for (const w of result.winners) {
          const name =
            winnerUsers.find((u) => u.id === w.userId)?.name ?? "Someone"
          ctx.announce({ type: "chipsWon", winner: name, chips: w.amount })
        }
      }

      const voterIds = roundVotes.map((v) => v.userId)
      if (voterIds.length) {
        const loggedIn = await tx
          .select({ id: user.id })
          .from(user)
          .where(and(inArray(user.id, voterIds), eq(user.isAnonymous, false)))
        const loggedInIds = new Set(loggedIn.map((u) => u.id))
        const winnerIds = new Set(
          result.refunded ? voterIds : result.winners.map((w) => w.userId),
        )
        for (const ledgerEntry of await tx
          .select({
            userId: roundChipLedger.userId,
            blind: roundChipLedger.blind,
            winnings: roundChipLedger.winnings,
          })
          .from(roundChipLedger)
          .where(eq(roundChipLedger.roundId, roundId))) {
          if (!loggedInIds.has(ledgerEntry.userId)) continue
          const net = ledgerEntry.winnings - ledgerEntry.blind
          await tx
            .insert(userChipProfile)
            .values({
              userId: ledgerEntry.userId,
              netChips: net,
              roundsPlayed: 1,
              roundsWon: winnerIds.has(ledgerEntry.userId) ? 1 : 0,
            })
            .onConflictDoUpdate({
              target: userChipProfile.userId,
              set: {
                netChips: sql`${userChipProfile.netChips} + ${net}`,
                roundsPlayed: sql`${userChipProfile.roundsPlayed} + 1`,
                roundsWon: winnerIds.has(ledgerEntry.userId)
                  ? sql`${userChipProfile.roundsWon} + 1`
                  : userChipProfile.roundsWon,
              },
            })
        }
      }
    })
  })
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
