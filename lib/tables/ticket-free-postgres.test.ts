// @vitest-environment node
import { expect, it, vi } from "vitest"
import postgres from "postgres"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined }),
}))
vi.mock("next/server", () => ({ after: vi.fn() }))
vi.mock("@/lib/realtime/server", () => ({ publishChanged: vi.fn() }))

const mocks = vi.hoisted(() => ({
  requireTableUser: vi.fn(),
  canJoinTable: vi.fn(),
}))
vi.mock("@/lib/session", () => ({
  requireTableUser: mocks.requireTableUser,
  requireFreshTableUser: mocks.requireTableUser,
}))
vi.mock("@/lib/tables/access", () => ({
  canJoinTable: mocks.canJoinTable,
  shareCookieName: () => "share",
}))

const databaseURL = process.env.TICKET_FREE_TEST_DATABASE_URL

it.skipIf(!databaseURL)(
  "keeps concurrent ticket-free votes in one private round and reveals them",
  async () => {
    const url = new URL(databaseURL!)
    if (
      url.hostname !== "127.0.0.1" ||
      url.pathname !== "/poker_ticket_free_test"
    )
      throw new Error("Use the dedicated local poker_ticket_free_test database")
    vi.stubEnv("POSTGRES_URL", databaseURL!)
    const client = postgres(databaseURL!, { prepare: false })
    const ids = Array.from({ length: 4 }, () => crypto.randomUUID())
    const [spaceId, tableId, dealer, player] = ids
    const slug = `test-${spaceId}`
    try {
      await client`insert into "user" (id, name, email) values
        (${dealer}, 'Dealer', ${`${dealer}@example.com`}),
        (${player}, 'Player', ${`${player}@example.com`})`
      await client`insert into space (id, name, slug, unit, deck) values
        (${spaceId}, 'Test', ${slug}, 'hours', '["1","5","8","?"]'::jsonb)`
      await client`insert into poker_table (id, space_id, name, dealer_id)
        values (${tableId}, ${spaceId}, 'Test', ${dealer})`
      mocks.canJoinTable.mockResolvedValue({
        table: { id: tableId, dealerId: dealer },
        space: { unit: "hours", deck: ["1", "5", "8", "?"] },
      })
      const { castVote, clearVotes, revealRound, startFreeRound, startRound } =
        await import("./actions")
      const { getTablePlay } = await import("./queries")
      mocks.requireTableUser
        .mockResolvedValueOnce({ id: dealer })
        .mockResolvedValueOnce({ id: player })
      const results = await Promise.all([
        castVote(slug, tableId, { roundId: null, value: "5" }),
        castVote(slug, tableId, { roundId: null, value: "8" }),
      ])
      expect(results).toEqual([{}, {}])
      const play = await getTablePlay(tableId, dealer)
      expect(play.ticketId).toBeNull()
      expect(play.votes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ userId: dealer, value: "5" }),
          expect.objectContaining({ userId: player, value: null }),
        ]),
      )
      expect(play.votes).toHaveLength(2)
      mocks.requireTableUser.mockResolvedValueOnce({ id: dealer })
      expect(await revealRound(slug, tableId, play.round!.id)).toEqual({})
      const revealed = await getTablePlay(tableId, dealer)
      expect(revealed.votes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ userId: dealer, value: "5" }),
          expect.objectContaining({ userId: player, value: "8" }),
        ]),
      )
      mocks.requireTableUser.mockResolvedValueOnce({ id: player })
      expect(
        await castVote(slug, tableId, { roundId: null, value: "1" }),
      ).toEqual({})
      const next = await getTablePlay(tableId, player)
      expect(next.round).toMatchObject({ n: 2, status: "voting" })
      expect(next.votes).toEqual([
        expect.objectContaining({ userId: player, value: "1" }),
      ])
      mocks.requireTableUser.mockResolvedValueOnce({ id: dealer })
      expect(await startFreeRound(slug, tableId, play.round!.id)).toEqual({
        error: "The round changed. Refresh and try again",
      })
      expect((await getTablePlay(tableId, dealer)).votes).toHaveLength(1)
      mocks.requireTableUser.mockResolvedValueOnce({ id: player })
      expect(await clearVotes(slug, tableId, next.round!.id)).toEqual({
        error: "Only the dealer can do that",
      })
      mocks.requireTableUser.mockResolvedValueOnce({ id: dealer })
      expect(await clearVotes(slug, tableId, next.round!.id)).toEqual({})
      expect((await getTablePlay(tableId, dealer)).votes).toEqual([])

      const ticketId = crypto.randomUUID()
      await client`insert into ticket (id, table_id, title, "order")
        values (${ticketId}, ${tableId}, 'Topic', 1)`
      mocks.requireTableUser.mockResolvedValueOnce({ id: dealer })
      expect(await startRound(slug, tableId, ticketId)).toEqual({})
      mocks.requireTableUser.mockResolvedValueOnce({ id: dealer })
      expect(await clearVotes(slug, tableId, next.round!.id)).toEqual({
        error: "The round changed. Refresh and try again",
      })
      mocks.requireTableUser.mockResolvedValueOnce({ id: dealer })
      expect(await revealRound(slug, tableId, next.round!.id)).toEqual({
        error: "The round changed. Refresh and try again",
      })
      mocks.requireTableUser.mockResolvedValueOnce({ id: player })
      expect(
        await castVote(slug, tableId, { roundId: next.round!.id, value: "5" }),
      ).toEqual({ error: "The round changed. Refresh and try again" })
      mocks.requireTableUser.mockResolvedValueOnce({ id: player })
      expect(
        await castVote(slug, tableId, { roundId: null, value: "5" }),
      ).toEqual({ error: "The round changed. Refresh and try again" })
    } finally {
      await client`delete from space where id = ${spaceId}`
      await client`delete from "user" where id in (${dealer}, ${player})`
      await client.end()
      vi.unstubAllEnvs()
    }
  },
)
