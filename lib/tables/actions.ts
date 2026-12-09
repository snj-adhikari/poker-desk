"use server"

import { and, eq, exists, inArray, sql } from "drizzle-orm"
import { refresh } from "next/cache"
import { cookies } from "next/headers"
import { after } from "next/server"

import { db } from "@/lib/db/client"
import { argument, round, ticket, vote } from "@/lib/db/schema"
import { publishChanged } from "@/lib/realtime/server"
import { requireTableUser } from "@/lib/session"
import type { ActionState } from "@/lib/spaces/actions"
import { canAgree } from "@/lib/table"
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
  const error = await fn({
    userId: user.id,
    tableId: found.table.id,
    deck: found.space.deck,
    unit: found.space.unit,
  })
  if (error) return { error }
  after(() => publishChanged(found.table.id))
  refresh()
  return {}
}

const tableTickets = (tableId: string) =>
  db.select({ id: ticket.id }).from(ticket).where(eq(ticket.tableId, tableId))

async function findRound(roundId: string, tableId: string) {
  const [found] = await db
    .select({ id: round.id, ticketId: round.ticketId, status: round.status })
    .from(round)
    .where(
      and(
        eq(round.id, roundId),
        inArray(round.ticketId, tableTickets(tableId)),
      ),
    )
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
      .select({ id: ticket.id })
      .from(ticket)
      .where(and(eq(ticket.id, ticketId), eq(ticket.tableId, ctx.tableId)))
    if (!found) return "That ticket is no longer here"
    const started = await db
      .insert(round)
      .values({
        ticketId,
        n: sql`(select coalesce(max(${round.n}), 0) + 1 from ${round} where ${round.ticketId} = ${ticketId})`,
      })
      .onConflictDoNothing()
      .returning({ id: round.id })
    if (!started.length) return "A round just started, try again"
  })
}

export async function castVote(
  slug: string,
  tableId: string,
  input: { roundId: string; value: string; confidence?: number },
) {
  return onTable(slug, tableId, false, async (ctx) => {
    const parsed = voteSchema.safeParse(input)
    if (!parsed.success) return invalid(parsed)
    const { roundId, value, confidence = null } = parsed.data
    if (
      !ctx.deck.includes(value) &&
      !(
        ctx.unit === "hours" &&
        Number.isFinite(Number(value)) &&
        Number(value) > 0 &&
        Number(value) <= 999
      )
    )
      return "Choose a card from the deck or enter custom hours"
    return db.transaction(async (tx) => {
      const [open] = await tx
        .select({ id: round.id })
        .from(round)
        .where(
          and(
            eq(round.id, roundId),
            eq(round.status, "voting"),
            inArray(round.ticketId, tableTickets(ctx.tableId)),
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
    })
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
    const moved = await db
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
          inArray(round.ticketId, tableTickets(ctx.tableId)),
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
}

export async function revealRound(
  slug: string,
  tableId: string,
  roundId: string,
) {
  return moveRound(slug, tableId, roundId, "voting", "revealed")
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
    if (!canAgree(found.status, parsed.data.value, ctx.deck))
      return "Reveal the cards and pick a number card first"
    await db
      .update(ticket)
      .set({ finalEstimate: parsed.data.value })
      .where(eq(ticket.id, found.ticketId))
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
