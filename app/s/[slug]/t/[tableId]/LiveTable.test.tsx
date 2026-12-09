import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { ME, members, space, tables } from "@/lib/mock"
import { LiveTable } from "./LiveTable"

const castVote = vi.hoisted(() => vi.fn(async () => ({})))
vi.mock("server-only", () => ({}))
vi.mock("@/lib/tables/actions", () => ({
  addArgument: vi.fn(),
  addTicket: vi.fn(),
  agreeEstimate: vi.fn(),
  argueRound: vi.fn(),
  castVote,
  clearVotes: vi.fn(),
  editTicket: vi.fn(),
  removeTicket: vi.fn(),
  revealRound: vi.fn(),
  startRound: vi.fn(),
  startFreeRound: vi.fn(),
}))
vi.mock("./useTableRealtime", () => ({ useTableRealtime: () => [] }))
afterEach(cleanup)

it("allows a player to submit an estimate without a ticket or started round", async () => {
  render(
    <LiveTable
      space={{ ...space, unit: "hours" }}
      table={tables[0]}
      members={members}
      tickets={[]}
      currentUserId={ME}
      play={{
        ticketId: null,
        round: null,
        votes: [],
        previous: [],
        arguments: [],
      }}
    />,
  )

  const card = screen.getByRole("radio", { name: "5 hours" })
  expect(card).toBeEnabled()
  fireEvent.click(card)
  await waitFor(() =>
    expect(castVote).toHaveBeenCalledWith(space.slug, tables[0].id, {
      roundId: null,
      value: "5",
    }),
  )
})

it("allows a new estimate after a ticket-free reveal", async () => {
  castVote.mockClear()
  render(
    <LiveTable
      space={{ ...space, unit: "hours" }}
      table={tables[0]}
      members={members}
      tickets={[]}
      currentUserId={ME}
      play={{
        ticketId: null,
        round: { id: "round-1", n: 1, status: "revealed" },
        votes: [{ userId: ME, value: "5", confidence: null }],
        previous: [],
        arguments: [],
      }}
    />,
  )

  const card = screen.getByRole("radio", { name: "8 hours" })
  expect(card).toBeEnabled()
  fireEvent.click(card)
  await waitFor(() =>
    expect(castVote).toHaveBeenCalledWith(space.slug, tables[0].id, {
      roundId: null,
      value: "8",
    }),
  )
})
