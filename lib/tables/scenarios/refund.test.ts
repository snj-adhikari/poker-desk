// @vitest-environment node
import { eq, inArray } from "drizzle-orm"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}))
vi.mock("next/server", () => ({ after: vi.fn() }))
vi.mock("@/lib/realtime/server", () => ({
  publishChanged: vi.fn(),
  publishChat: vi.fn(),
}))

const state = vi.hoisted(() => ({
  user: null as { id: string; anonymous: boolean } | null,
}))
vi.mock("@/lib/session", () => {
  const current = async () => ({
    id: state.user!.id,
    isAnonymous: state.user!.anonymous,
  })
  return { requireTableUser: current, requireFreshTableUser: current }
})
vi.mock("@/lib/db/client", async () => {
  const { createScenarioDb } = await import("./harness")
  return { db: (await createScenarioDb()).db }
})

import { db as rawDb } from "@/lib/db/client"
import * as s from "@/lib/db/schema"
import * as actions from "@/lib/tables/actions"
import {
  addTickets,
  balances,
  profiles,
  seedRoom,
  type ScenarioDb,
} from "./harness"

const db = rawDb as unknown as ScenarioDb
type Room = Awaited<ReturnType<typeof seedRoom>>

const sum = (record: Record<string, number>) =>
  Object.values(record).reduce((a, b) => a + b, 0)

async function vote(
  room: Room,
  ticketId: string,
  votes: Record<string, string>,
) {
  state.user = room.people.Ana
  await actions.startRound(room.slug, room.tableId, ticketId)
  const [started] = await db
    .select()
    .from(s.round)
    .where(eq(s.round.ticketId, ticketId))
  for (const [name, value] of Object.entries(votes)) {
    state.user = room.people[name]
    await actions.castVote(room.slug, room.tableId, {
      roundId: started.id,
      value,
    })
  }
  return started.id
}

async function reveal(room: Room, roundId: string) {
  state.user = room.people.Ana
  await actions.revealRound(room.slug, room.tableId, roundId)
}

async function setup() {
  const room = await seedRoom(db, ["Ana", "Ben", "Cy", "Di"])
  const ticketIds = await addTickets(db, room.tableId, ["One", "Two", "Three"])
  return { room, ticketIds }
}

const rows = {
  rounds: (ticketIds: string[]) =>
    db.select().from(s.round).where(inArray(s.round.ticketId, ticketIds)),
  ledger: (roundId: string) =>
    db
      .select()
      .from(s.roundChipLedger)
      .where(eq(s.roundChipLedger.roundId, roundId)),
  results: (roundId: string) =>
    db
      .select()
      .from(s.roundChipResult)
      .where(eq(s.roundChipResult.roundId, roundId)),
}

beforeEach(() => {
  state.user = null
})

describe("removing a ticket whose round is still voting", () => {
  it("removeTicket refunds each voter's blind and drops the round", async () => {
    const { room, ticketIds } = await setup()
    const roundId = await vote(room, ticketIds[0], { Ben: "5", Cy: "3" })
    expect(sum(await balances(db, room.tableId))).toBe(1996)

    state.user = room.people.Ana
    expect(
      await actions.removeTicket(room.slug, room.tableId, ticketIds[0]),
    ).toEqual({})
    expect(await balances(db, room.tableId)).toEqual({
      [room.people.Ben.id]: 1000,
      [room.people.Cy.id]: 1000,
    })
    expect(await rows.rounds(ticketIds)).toEqual([])
    expect(await rows.ledger(roundId)).toEqual([])
    expect(
      await profiles(
        db,
        room.members.map((m) => m.id),
      ),
    ).toEqual({})
  })

  it("clearTickets refunds every unfinalised round on the table and nothing twice", async () => {
    const { room, ticketIds } = await setup()
    await vote(room, ticketIds[0], { Ben: "5", Cy: "3" })
    await vote(room, ticketIds[1], { Ben: "8", Di: "8" })
    expect(sum(await balances(db, room.tableId))).toBe(2992)

    state.user = room.people.Ana
    expect(await actions.clearTickets(room.slug, room.tableId)).toEqual({})
    const after = await balances(db, room.tableId)
    expect(sum(after)).toBe(3000)
    expect(Object.values(after)).toEqual([1000, 1000, 1000])

    expect(await actions.clearTickets(room.slug, room.tableId)).toEqual({})
    expect(await balances(db, room.tableId)).toEqual(after)
  })

  it("removing the same ticket twice refunds once", async () => {
    const { room, ticketIds } = await setup()
    await vote(room, ticketIds[0], { Ben: "5" })
    state.user = room.people.Ana
    await actions.removeTicket(room.slug, room.tableId, ticketIds[0])
    await actions.removeTicket(room.slug, room.tableId, ticketIds[0])
    expect(await balances(db, room.tableId)).toEqual({
      [room.people.Ben.id]: 1000,
    })
  })
})

describe("removing a ticket whose round was revealed but not finalised", () => {
  it("undoes the pot, the winnings, the dealer top-up and the profile changes", async () => {
    const room = await seedRoom(db, ["Ana", "Ben", "Cy", "Di", "Eli"])
    const [ticketId] = await addTickets(db, room.tableId, ["Split"])
    const roundId = await vote(room, ticketId, {
      Ana: "1",
      Ben: "5",
      Cy: "5",
      Di: "5",
      Eli: "13",
    })
    await reveal(room, roundId)
    const [result] = await rows.results(roundId)
    expect(result).toMatchObject({ dealerTopUp: 2, refunded: false })
    expect(sum(await balances(db, room.tableId))).toBe(5000)
    expect(
      (await profiles(db, [room.people.Ben.id]))[room.people.Ben.id],
    ).toMatchObject({ netChips: 2, roundsPlayed: 1, roundsWon: 1 })

    state.user = room.people.Ana
    expect(
      await actions.removeTicket(room.slug, room.tableId, ticketId),
    ).toEqual({})
    const after = await balances(db, room.tableId)
    expect(Object.values(after)).toEqual([1000, 1000, 1000, 1000, 1000])
    const profile = await profiles(
      db,
      room.members.map((m) => m.id),
    )
    for (const p of room.members)
      expect(profile[p.id]).toMatchObject({
        netChips: 0,
        roundsPlayed: 0,
        roundsWon: 0,
      })
    expect(await rows.ledger(roundId)).toEqual([])
    expect(await rows.results(roundId)).toEqual([])
  })

  it("leaves a refunded round's balances at 1000 and the profile alone", async () => {
    const { room, ticketIds } = await setup()
    const roundId = await vote(room, ticketIds[0], { Ben: "?", Cy: "?" })
    await reveal(room, roundId)
    state.user = room.people.Ana
    await actions.clearTickets(room.slug, room.tableId)
    expect(Object.values(await balances(db, room.tableId))).toEqual([
      1000, 1000,
    ])
    expect(
      await profiles(
        db,
        room.members.map((m) => m.id),
      ),
    ).toEqual({})
  })
})

describe("finalised tickets", () => {
  it("keep their round, ledger, bonus and chips through every removal path", async () => {
    const { room, ticketIds } = await setup()
    const finalisedRound = await vote(room, ticketIds[0], {
      Ben: "3",
      Cy: "5",
      Di: "5",
    })
    await reveal(room, finalisedRound)
    state.user = room.people.Ana
    await actions.finaliseTicket(room.slug, room.tableId, ticketIds[0], "5")
    await vote(room, ticketIds[1], { Ben: "8", Cy: "2" })
    const before = await balances(db, room.tableId)
    const ledgerBefore = await db
      .select()
      .from(s.roundChipLedger)
      .where(eq(s.roundChipLedger.roundId, finalisedRound))
    const profileBefore = await profiles(
      db,
      room.members.map((m) => m.id),
    )

    state.user = room.people.Ana
    await actions.clearTickets(room.slug, room.tableId)
    const after = await balances(db, room.tableId)
    expect(after[room.people.Ben.id]).toBe(before[room.people.Ben.id] + 2)
    expect(after[room.people.Cy.id]).toBe(before[room.people.Cy.id] + 2)
    expect(after[room.people.Di.id]).toBe(before[room.people.Di.id])
    expect(
      await db
        .select()
        .from(s.roundChipLedger)
        .where(eq(s.roundChipLedger.roundId, finalisedRound)),
    ).toEqual(ledgerBefore)
    expect(
      await profiles(
        db,
        room.members.map((m) => m.id),
      ),
    ).toEqual(profileBefore)
    expect(await db.select().from(s.ticketFinalise)).toHaveLength(1)
    expect(await db.select().from(s.ticketBonusLedger)).not.toHaveLength(0)

    await actions.clearTickets(room.slug, room.tableId)
    expect(await balances(db, room.tableId)).toEqual(after)
  })
})
