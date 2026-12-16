// @vitest-environment node
import { eq, inArray } from "drizzle-orm"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn(), revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => (state.token ? { value: state.token } : undefined),
  }),
}))
vi.mock("next/server", () => ({ after: vi.fn() }))
vi.mock("@/lib/realtime/server", () => ({
  publishChanged: vi.fn(),
  publishChat: vi.fn(),
}))

const state = vi.hoisted(() => ({
  user: null as { id: string; anonymous: boolean } | null,
  token: undefined as string | undefined,
  shareToken: undefined as string | undefined,
}))
vi.mock("@/lib/session", () => {
  const current = async () => ({
    id: state.user!.id,
    isAnonymous: state.user!.anonymous,
  })
  return {
    requireTableUser: current,
    requireFreshTableUser: current,
    requireFreshUser: current,
    requireUser: current,
  }
})
vi.mock("@/lib/db/client", async () => {
  const { createScenarioDb } = await import("./harness")
  return { db: (await createScenarioDb()).db }
})

import { db as rawDb } from "@/lib/db/client"
import * as s from "@/lib/db/schema"
import { removeMember } from "@/lib/spaces/actions"
import * as actions from "@/lib/tables/actions"
import { createShareLink } from "@/lib/tables/share-actions"
import {
  addTickets,
  balances,
  profiles,
  seedRoom,
  type Person,
  type ScenarioDb,
} from "./harness"

const db = rawDb as unknown as ScenarioDb
type Room = Awaited<ReturnType<typeof seedRoom>>

const sum = (record: Record<string, number>) =>
  Object.values(record).reduce((a, b) => a + b, 0)

function bind(room: Room) {
  const { slug, tableId } = room
  const as = <T>(person: Person, run: () => Promise<T>) => {
    state.user = person
    state.token = person.anonymous ? state.shareToken : undefined
    return run()
  }
  return {
    as,
    vote: (p: Person, value: string, roundId: string | null) =>
      as(p, () => actions.castVote(slug, tableId, { roundId, value })),
    start: (p: Person, ticketId: string) =>
      as(p, () => actions.startRound(slug, tableId, ticketId)),
    reveal: (p: Person, roundId: string) =>
      as(p, () => actions.revealRound(slug, tableId, roundId)),
    finalise: (p: Person, ticketId: string, value: string) =>
      as(p, () => actions.finaliseTicket(slug, tableId, ticketId, value)),
    latestRoundId: async (ticketId: string) => {
      const rows = await db
        .select({ id: s.round.id })
        .from(s.round)
        .where(eq(s.round.ticketId, ticketId))
        .orderBy(s.round.n)
      return rows.at(-1)!.id
    },
    openShare: async () => {
      state.token = undefined
      state.user = room.people.Ana
      state.shareToken = (await createShareLink(slug, tableId)).token
    },
  }
}

async function play(
  room: Room,
  votes: Record<string, string>,
  ticketId: string,
) {
  const t = bind(room)
  expect(await t.start(room.people.Ana, ticketId)).toEqual({})
  const roundId = await t.latestRoundId(ticketId)
  for (const [name, value] of Object.entries(votes))
    expect(await t.vote(room.people[name], value, roundId)).toEqual({})
  expect(await t.reveal(room.people.Ana, roundId)).not.toHaveProperty("error")
  return { t, roundId }
}

const resultFor = async (roundId: string) =>
  (
    await db
      .select()
      .from(s.roundChipResult)
      .where(eq(s.roundChipResult.roundId, roundId))
  )[0]

const ledgerFor = (roundId: string) =>
  db
    .select()
    .from(s.roundChipLedger)
    .where(eq(s.roundChipLedger.roundId, roundId))

const ids = (room: Room) => Object.values(room.people).map((p) => p.id)

const FIVE = ["Ana", "Ben", "Cy", "Di", "Eli"]

beforeEach(() => {
  state.user = null
  state.token = undefined
  state.shareToken = undefined
})

describe("(a) five players reaching consensus", () => {
  it("pays the closest voter the pot and the bonuses by distance from the final", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Checkout"])
    const { t, roundId } = await play(
      room,
      { Ana: "2", Ben: "3", Cy: "5", Di: "8", Eli: "13" },
      ticketId,
    )
    expect(await resultFor(roundId)).toMatchObject({
      pot: 10,
      refunded: false,
      dealerTopUp: 0,
    })
    const afterRound = await balances(db, room.tableId)
    expect(afterRound[room.people.Cy.id]).toBe(1008)
    expect(afterRound[room.people.Ben.id]).toBe(998)

    expect(await t.finalise(room.people.Ana, ticketId, "5")).toEqual({})
    const after = await balances(db, room.tableId)
    const expected = { Ana: 998, Ben: 1003, Cy: 1018, Di: 1003, Eli: 998 }
    for (const [name, balance] of Object.entries(expected))
      expect(after[room.people[name].id]).toBe(balance)
    const bonus = await db
      .select()
      .from(s.ticketBonusLedger)
      .where(eq(s.ticketBonusLedger.ticketId, ticketId))
    expect(bonus.reduce((a, b) => a + b.bonus, 0)).toBe(20)
    expect(sum(after)).toBe(5000 + 20)

    const profile = await profiles(db, ids(room))
    for (const p of room.members)
      expect(profile[p.id].netChips).toBe(after[p.id] - 1000)
    expect(profile[room.people.Cy.id]).toMatchObject({
      roundsPlayed: 1,
      roundsWon: 1,
    })
  })

  it("refunds a unanimous round and pays everyone the exact bonus", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Search"])
    const { t, roundId } = await play(
      room,
      Object.fromEntries(FIVE.map((name) => [name, "5"])),
      ticketId,
    )
    expect(await resultFor(roundId)).toMatchObject({ refunded: true })
    expect(sum(await balances(db, room.tableId))).toBe(5000)
    await t.finalise(room.people.Ana, ticketId, "5")
    const after = await balances(db, room.tableId)
    expect(Object.values(after)).toEqual([1010, 1010, 1010, 1010, 1010])
  })
})

it("lets the dealer re-vote a revealed ticket in a second round", async () => {
  const room = await seedRoom(db, ["Ana", "Ben"])
  const [ticketId] = await addTickets(db, room.tableId, ["Again"])
  const { t } = await play(room, { Ana: "3", Ben: "8" }, ticketId)
  expect(await t.start(room.people.Ana, ticketId)).toEqual({})
  const rounds = await db
    .select()
    .from(s.round)
    .where(eq(s.round.ticketId, ticketId))
  expect(rounds.map((r) => [r.n, r.status]).sort()).toEqual([
    [1, "revealed"],
    [2, "voting"],
  ])
})

describe("(b) split pots and uneven shares", () => {
  it("splits an uneven pot three ways with the dealer covering the rounding", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Reports"])
    const { t, roundId } = await play(
      room,
      { Ana: "1", Ben: "5", Cy: "5", Di: "5", Eli: "13" },
      ticketId,
    )
    const result = await resultFor(roundId)
    expect(result).toMatchObject({ pot: 10, dealerTopUp: 2, refunded: false })
    const ledger = await ledgerFor(roundId)
    const blinds = ledger.reduce((a, r) => a + r.blind, 0)
    const winnings = ledger.reduce((a, r) => a + r.winnings, 0)
    expect(blinds).toBe(result.pot)
    expect(winnings).toBe(result.pot + result.dealerTopUp)
    const afterRound = await balances(db, room.tableId)
    expect(sum(afterRound)).toBe(5000)
    expect(afterRound[room.people.Ana.id]).toBe(996)
    for (const name of ["Ben", "Cy", "Di"])
      expect(afterRound[room.people[name].id]).toBe(1002)

    await t.finalise(room.people.Ana, ticketId, "8")
    const after = await balances(db, room.tableId)
    expect(sum(after)).toBe(5000 + 25)
    expect(after[room.people.Eli.id]).toBe(1008)
    const profile = await profiles(db, ids(room))
    for (const p of room.members)
      expect({ name: p.name, net: profile[p.id].netChips }).toEqual({
        name: p.name,
        net: after[p.id] - 1000,
      })
  })

  it("splits evenly between two winners and keeps a guest's chips out of profiles", async () => {
    const room = await seedRoom(db, ["Ana", "Ben", "Cy", "Di"], {
      guests: ["Gus"],
    })
    const [ticketId] = await addTickets(db, room.tableId, ["Billing"])
    const t = bind(room)
    await t.openShare()
    const { roundId } = await play(
      room,
      { Ben: "5", Gus: "5", Di: "1", Cy: "13" },
      ticketId,
    )
    expect(await resultFor(roundId)).toMatchObject({ pot: 8, dealerTopUp: 0 })
    const after = await balances(db, room.tableId)
    expect(after[room.people.Gus.id]).toBe(1002)
    expect(after[room.people.Ben.id]).toBe(1002)
    expect(room.people.Ana.id in after).toBe(false)
    expect(sum(after)).toBe(4000)
    const profile = await profiles(db, ids(room))
    expect(room.people.Gus.id in profile).toBe(false)
    expect(profile[room.people.Ben.id].netChips).toBe(2)
    expect(profile[room.people.Di.id].netChips).toBe(-2)
  })
})

describe("(c) refund path", () => {
  it("returns every blind when all votes are cards without a number", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Unknown"])
    const { roundId } = await play(
      room,
      Object.fromEntries(FIVE.map((name) => [name, "?"])),
      ticketId,
    )
    expect(await resultFor(roundId)).toMatchObject({ pot: 0, refunded: true })
    const ledger = await ledgerFor(roundId)
    expect(ledger.every((r) => r.winnings === r.blind)).toBe(true)
    expect(Object.values(await balances(db, room.tableId))).toEqual([
      1000, 1000, 1000, 1000, 1000,
    ])
    expect(await profiles(db, ids(room))).toEqual({})
  })

  it("keeps the whole table whole when a lone question mark sits out a split", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Mixed"])
    await play(
      room,
      { Ana: "5", Ben: "5", Cy: "5", Di: "5", Eli: "?" },
      ticketId,
    )
    expect(sum(await balances(db, room.tableId))).toBe(5000)
  })
})

describe("(d) joining late and leaving mid-round", () => {
  it("counts a late member, a late guest and a voter who then leaves", async () => {
    const room = await seedRoom(db, ["Ana", "Ben", "Di"], { guests: ["Gus"] })
    const [ticketId] = await addTickets(db, room.tableId, ["Onboarding"])
    const t = bind(room)
    expect(await t.start(room.people.Ana, ticketId)).toEqual({})
    const roundId = await t.latestRoundId(ticketId)
    await t.vote(room.people.Ben, "5", roundId)
    await t.vote(room.people.Di, "3", roundId)

    const [cy] = await db
      .insert(s.user)
      .values({ id: crypto.randomUUID(), name: "Cy", email: "cy@example.com" })
      .returning()
    await db
      .insert(s.spaceMember)
      .values({ spaceId: room.spaceId, userId: cy.id, role: "member" })
    const late: Person = { id: cy.id, name: "Cy", anonymous: false }
    await t.openShare()
    expect(await t.vote(late, "5", roundId)).toEqual({})
    expect(await t.vote(room.people.Gus, "8", roundId)).toEqual({})
    expect(await t.vote(room.people.Ana, "5", roundId)).toEqual({})

    state.token = undefined
    state.user = room.people.Ana
    expect(await removeMember(room.slug, room.people.Di.id)).toEqual({})
    expect(await t.vote(room.people.Di, "13", roundId)).toEqual({
      error: "You cannot see this table",
    })

    expect(await t.reveal(room.people.Ana, roundId)).not.toHaveProperty("error")
    const ledger = await ledgerFor(roundId)
    expect(ledger.map((r) => r.userId).sort()).toEqual(
      [
        room.people.Ana.id,
        room.people.Ben.id,
        room.people.Di.id,
        cy.id,
        room.people.Gus.id,
      ].sort(),
    )
    expect(await resultFor(roundId)).toMatchObject({ pot: 10, dealerTopUp: 2 })
    expect(sum(await balances(db, room.tableId))).toBe(5000)
  })

  it("keeps a late arrival out of a round that has already been revealed", async () => {
    const room = await seedRoom(db, ["Ana", "Ben", "Cy"])
    const [ticketId] = await addTickets(db, room.tableId, ["Late"])
    const { t, roundId } = await play(room, { Ana: "3", Ben: "5" }, ticketId)
    expect(await t.vote(room.people.Cy, "5", roundId)).toEqual({
      error: "Voting has closed for this round",
    })
    expect(await t.vote(room.people.Cy, "5", null)).toEqual({
      error: "The round changed. Refresh and try again",
    })
    const balance = await balances(db, room.tableId)
    expect(room.people.Cy.id in balance).toBe(false)
  })
})

describe("(e) dealer-only actions", () => {
  it("rejects every dealer action from a player or a guest and changes nothing", async () => {
    const room = await seedRoom(db, ["Ana", "Ben"], { guests: ["Gus"] })
    const [ticketId] = await addTickets(db, room.tableId, ["Guarded"])
    const t = bind(room)
    await t.openShare()
    const { slug, tableId } = room
    const fake = crypto.randomUUID()
    const attempts: [string, () => Promise<{ error?: string }>][] = [
      ["addTicket", () => actions.addTicket(slug, tableId, { title: "X" })],
      [
        "editTicket",
        () => actions.editTicket(slug, tableId, ticketId, { title: "Y" }),
      ],
      ["removeTicket", () => actions.removeTicket(slug, tableId, ticketId)],
      ["clearTickets", () => actions.clearTickets(slug, tableId)],
      ["startRound", () => actions.startRound(slug, tableId, ticketId)],
      ["advanceTicket", () => actions.advanceTicket(slug, tableId, fake)],
      ["startFreeRound", () => actions.startFreeRound(slug, tableId, fake)],
      ["startOpenRound", () => actions.startOpenRound(slug, tableId)],
      ["clearVotes", () => actions.clearVotes(slug, tableId, fake)],
      ["revealRound", () => actions.revealRound(slug, tableId, fake)],
      ["argueRound", () => actions.argueRound(slug, tableId, fake)],
      [
        "agreeEstimate",
        () =>
          actions.agreeEstimate(slug, tableId, { roundId: fake, value: "5" }),
      ],
      ["closeArgue", () => actions.closeArgue(slug, tableId, fake)],
      [
        "finaliseTicket",
        () => actions.finaliseTicket(slug, tableId, ticketId, "5"),
      ],
    ]
    for (const person of [room.people.Ben, room.people.Gus])
      for (const [name, attempt] of attempts)
        expect(
          { name, ...(await t.as(person, attempt)) },
          `${person.name} ${name}`,
        ).toEqual({ name, error: "Only the dealer can do that" })

    const rounds = await db.select().from(s.round)
    const tickets = await db
      .select()
      .from(s.ticket)
      .where(eq(s.ticket.tableId, tableId))
    const finalised = await db.select().from(s.ticketFinalise)
    expect(rounds.filter((r) => r.ticketId === ticketId)).toEqual([])
    expect(tickets).toMatchObject([{ id: ticketId, title: "Guarded" }])
    expect(finalised.filter((f) => f.ticketId === ticketId)).toEqual([])
    expect(await t.start(room.people.Ana, ticketId)).toEqual({})
  })
})

describe("(f) racing dealers and double clicks", () => {
  it("charges each voter one blind when everyone votes twice at once", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Race"])
    const t = bind(room)
    await t.start(room.people.Ana, ticketId)
    const roundId = await t.latestRoundId(ticketId)
    const results = await Promise.all(
      FIVE.flatMap((name) => [
        t.vote(room.people[name], "5", roundId),
        t.vote(room.people[name], "8", roundId),
      ]),
    )
    expect(results.every((r) => !r.error)).toBe(true)
    expect(Object.values(await balances(db, room.tableId))).toEqual([
      998, 998, 998, 998, 998,
    ])
    expect(await ledgerFor(roundId)).toHaveLength(5)
  })

  it("pays a round out once when reveal is clicked twice, or by a player at the same time", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Reveal"])
    const t = bind(room)
    await t.start(room.people.Ana, ticketId)
    const roundId = await t.latestRoundId(ticketId)
    for (const [name, value] of Object.entries({
      Ana: "1",
      Ben: "5",
      Cy: "5",
      Di: "5",
      Eli: "13",
    }))
      await t.vote(room.people[name], value, roundId)
    const results = await Promise.all([
      t.reveal(room.people.Ana, roundId),
      t.reveal(room.people.Ana, roundId),
      t.reveal(room.people.Ben, roundId),
    ])
    expect(results.filter((r) => !("error" in r))).toHaveLength(1)
    expect(results.filter((r) => "error" in r).map((r) => r.error)).toContain(
      "Only the dealer can do that",
    )
    const rows = await db
      .select()
      .from(s.roundChipResult)
      .where(eq(s.roundChipResult.roundId, roundId))
    expect(rows).toHaveLength(1)
    const after = await balances(db, room.tableId)
    expect(sum(after)).toBe(5000)
    expect(after[room.people.Ben.id]).toBe(1002)
    expect(await profiles(db, ids(room))).toMatchObject({
      [room.people.Ben.id]: { roundsPlayed: 1, roundsWon: 1 },
    })
  })

  it("applies bonuses once for a double-clicked finalise and ignores a later change", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Finalise"])
    const { t } = await play(
      room,
      { Ana: "2", Ben: "3", Cy: "5", Di: "8", Eli: "13" },
      ticketId,
    )
    const before = sum(await balances(db, room.tableId))
    const results = await Promise.all([
      t.finalise(room.people.Ana, ticketId, "5"),
      t.finalise(room.people.Ana, ticketId, "5"),
      t.finalise(room.people.Ben, ticketId, "5"),
    ])
    expect(results.map((r) => r.error)).toEqual([
      undefined,
      undefined,
      "Only the dealer can do that",
    ])
    expect(await t.finalise(room.people.Ana, ticketId, "8")).toEqual({})
    expect(sum(await balances(db, room.tableId))).toBe(before + 20)
    const finalised = await db
      .select()
      .from(s.ticketFinalise)
      .where(eq(s.ticketFinalise.ticketId, ticketId))
    expect(finalised).toMatchObject([{ finalValue: "5" }])
    const bonus = await db
      .select()
      .from(s.ticketBonusLedger)
      .where(inArray(s.ticketBonusLedger.ticketId, [ticketId]))
    expect(bonus).toHaveLength(3)
  })

  it("starts one round when the dealer double-clicks start", async () => {
    const room = await seedRoom(db, FIVE)
    const [ticketId] = await addTickets(db, room.tableId, ["Start"])
    const t = bind(room)
    const results = await Promise.all([
      t.start(room.people.Ana, ticketId),
      t.start(room.people.Ana, ticketId),
    ])
    expect(results.filter((r) => !r.error)).toHaveLength(1)
    const rounds = await db
      .select()
      .from(s.round)
      .where(eq(s.round.ticketId, ticketId))
    expect(rounds).toHaveLength(1)
  })
})
