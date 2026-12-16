import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { ME, members, space, tables, tickets } from "@/lib/mock"
import { LiveTable } from "./LiveTable"

const castVote = vi.hoisted(() => vi.fn(async () => ({})))
const revealRound = vi.hoisted(() => vi.fn())
const refresh = vi.hoisted(() => vi.fn())
const startRound = vi.hoisted(() => vi.fn(async () => ({})))
const startOpenRound = vi.hoisted(() => vi.fn(async () => ({})))
const advanceTicket = vi.hoisted(() => vi.fn(async () => ({})))
const clearTickets = vi.hoisted(() =>
  vi.fn<(slug: string, id: string) => Promise<{ error?: string }>>(
    async () => ({}),
  ),
)
vi.mock("server-only", () => ({}))

const emptyChips = {
  roles: {},
  chipBalances: {},
  chipLedger: [],
  argues: {},
  argueClosedAt: null,
  penaltyVotes: {},
  finalise: null,
}
vi.mock("@/lib/tables/actions", () => ({
  addArgument: vi.fn(),
  addTicket: vi.fn(),
  advanceTicket,
  agreeEstimate: vi.fn(),
  argueRound: vi.fn(),
  castVote,
  clearTickets,
  clearVotes: vi.fn(),
  editTicket: vi.fn(),
  removeTicket: vi.fn(),
  revealRound,
  setParticipantRole: vi.fn(),
  startRound,
  startFreeRound: vi.fn(),
  startOpenRound,
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }))
vi.mock("./useTableRealtime", () => ({ useTableRealtime: () => [] }))
vi.mock("./JiraImport", () => ({
  JiraImport: () => <p>Connect to Atlassian</p>,
}))
afterEach(() => {
  cleanup()
  clearTickets.mockClear()
})

it("advances to the next ticket without wrapping after the last ticket", async () => {
  const selectedTickets = tickets.slice(0, 2)
  const table = { ...tables[0], dealerId: ME }
  const play = {
    ticketId: selectedTickets[0].id,
    round: { id: "round-1", n: 1, status: "revealed" as const },
    votes: [],
    previous: [],
    arguments: [],
    ...emptyChips,
  }
  const { rerender } = render(
    <LiveTable
      space={space}
      table={table}
      members={members}
      tickets={selectedTickets}
      currentUserId={ME}
      play={play}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Next ticket" }))
  await waitFor(() =>
    expect(advanceTicket).toHaveBeenCalledWith(space.slug, table.id, "round-1"),
  )
  rerender(
    <LiveTable
      space={space}
      table={table}
      members={members}
      tickets={selectedTickets}
      currentUserId={ME}
      play={{ ...play, ticketId: selectedTickets[1].id }}
    />,
  )
  expect(screen.getByRole("button", { name: "Next ticket" })).toBeDisabled()
})

it("keeps manual ticket entry optional while offering Jira", () => {
  render(
    <LiveTable
      space={space}
      table={{ ...tables[0], dealerId: ME }}
      members={members}
      tickets={[]}
      currentUserId={ME}
      play={{
        ticketId: null,
        round: null,
        votes: [],
        previous: [],
        arguments: [],
        ...emptyChips,
      }}
    />,
  )

  expect(screen.getByText(/estimate without a ticket/i)).toBeVisible()
  expect(screen.getByText("Connect to Atlassian")).toBeVisible()
  expect(screen.queryByLabelText("Title")).not.toBeVisible()
  fireEvent.click(screen.getByText("Add a ticket manually"))
  expect(screen.getByLabelText("Title")).toBeVisible()
})

const preRound = {
  ticketId: null,
  round: null,
  votes: [],
  previous: [],
  arguments: [],
  ...emptyChips,
}

it("shows the dealer a start panel over the faded table and starts the first ticket", async () => {
  startRound.mockClear()
  const selected = tickets.slice(0, 3)
  render(
    <LiveTable
      space={space}
      table={{ ...tables[0], dealerId: ME }}
      members={members}
      tickets={selected}
      currentUserId={ME}
      play={preRound}
    />,
  )
  expect(
    screen.getByRole("heading", { name: "Start the round with 3 tickets" }),
  ).toBeInTheDocument()
  expect(screen.getByText(selected[0].title, { exact: false })).toBeVisible()
  expect(screen.getByRole("region", { name: "Table" })).toHaveAttribute(
    "data-dimmed",
  )
  expect(screen.queryByText(/of \d+ voted/)).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "Start ticket" }))
  await waitFor(() =>
    expect(startRound).toHaveBeenCalledWith(
      space.slug,
      tables[0].id,
      selected[0].id,
    ),
  )
})

it("shows the loading state until the round is live", async () => {
  let finish: (value: object) => void = () => {}
  startRound.mockImplementationOnce(
    () => new Promise((resolve) => (finish = resolve)),
  )
  render(
    <LiveTable
      space={space}
      table={{ ...tables[0], dealerId: ME }}
      members={members}
      tickets={tickets.slice(0, 1)}
      currentUserId={ME}
      play={preRound}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Start ticket" }))
  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent("Starting the round"),
  )
  expect(screen.getByRole("button", { name: "Start ticket" })).toBeDisabled()
  finish({})
  await waitFor(() => expect(screen.getByRole("status")).toBeEmptyDOMElement())
})

it("starts an open round from the dealer panel when there are no tickets", async () => {
  startOpenRound.mockClear()
  render(
    <LiveTable
      space={space}
      table={{ ...tables[0], dealerId: ME }}
      members={members}
      tickets={[]}
      currentUserId={ME}
      play={preRound}
    />,
  )
  expect(
    screen.getByRole("heading", { name: "Start an open estimation round" }),
  ).toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "Start round" }))
  await waitFor(() =>
    expect(startOpenRound).toHaveBeenCalledWith(space.slug, tables[0].id),
  )
})

it("tells other players the dealer will start, without a start button or voting", () => {
  render(
    <LiveTable
      space={space}
      table={{ ...tables[0], dealerId: members[1].userId }}
      members={members}
      tickets={tickets.slice(0, 2)}
      currentUserId={ME}
      play={preRound}
    />,
  )
  expect(
    screen.getByRole("heading", {
      name: "The dealer will start the round shortly",
    }),
  ).toBeInTheDocument()
  expect(screen.getByText("2 tickets queued")).toBeInTheDocument()
  expect(
    screen.queryByRole("button", { name: /^Start/ }),
  ).not.toBeInTheDocument()
  expect(screen.getByRole("radio", { name: /^5/ })).toBeDisabled()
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
        ...emptyChips,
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

const idlePlay = {
  ticketId: null,
  round: null,
  votes: [],
  previous: [],
  arguments: [],
  ...emptyChips,
}

it("hides Clear tickets when the room has no tickets", () => {
  render(
    <LiveTable
      space={space}
      table={{ ...tables[0], dealerId: ME }}
      members={members}
      tickets={[]}
      currentUserId={ME}
      play={idlePlay}
    />,
  )
  expect(screen.queryByRole("button", { name: "Clear tickets" })).toBeNull()
})

it("hides Clear tickets from anyone but the dealer", () => {
  render(
    <LiveTable
      space={space}
      table={{ ...tables[0], dealerId: "someone-else" }}
      members={members}
      tickets={tickets.slice(0, 2)}
      currentUserId={ME}
      play={idlePlay}
    />,
  )
  expect(screen.queryByRole("button", { name: "Clear tickets" })).toBeNull()
})

it("clears tickets only after the dealer confirms", async () => {
  const table = { ...tables[0], dealerId: ME }
  render(
    <LiveTable
      space={space}
      table={table}
      members={members}
      tickets={tickets.slice(0, 2)}
      currentUserId={ME}
      play={idlePlay}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Clear tickets" }))
  const dialog = await screen.findByRole("dialog", {
    name: "Clear all tickets and start a fresh round?",
  })
  expect(clearTickets).not.toHaveBeenCalled()
  fireEvent.click(within(dialog).getByRole("button", { name: "Clear tickets" }))
  await waitFor(() =>
    expect(clearTickets).toHaveBeenCalledWith(space.slug, table.id),
  )
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
})

it("keeps the popup open and shows the error when clearing fails", async () => {
  clearTickets.mockResolvedValueOnce({ error: "Only the dealer can do that" })
  render(
    <LiveTable
      space={space}
      table={{ ...tables[0], dealerId: ME }}
      members={members}
      tickets={tickets.slice(0, 2)}
      currentUserId={ME}
      play={idlePlay}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Clear tickets" }))
  const dialog = await screen.findByRole("dialog")
  fireEvent.click(within(dialog).getByRole("button", { name: "Clear tickets" }))
  await waitFor(() => expect(clearTickets).toHaveBeenCalled())
  expect(screen.getByRole("dialog")).toBeInTheDocument()
})

it("shows revealed cards from the action result before the page refresh lands", async () => {
  const table = { ...tables[0], dealerId: ME }
  const voter = members.find((m) => m.userId !== ME)!.userId
  const play = {
    ticketId: tickets[0].id,
    round: { id: "round-1", n: 1, status: "voting" as const },
    votes: [{ userId: voter, value: null, confidence: null }],
    previous: [],
    arguments: [],
    ...emptyChips,
  }
  let finish: (value: unknown) => void = () => {}
  revealRound.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
  render(
    <LiveTable
      space={space}
      table={table}
      members={members}
      tickets={tickets}
      currentUserId={ME}
      play={play}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Reveal cards" }))
  expect(
    await screen.findByRole("button", { name: "Revealing…" }),
  ).toBeDisabled()
  finish({
    reveal: {
      roundId: "round-1",
      votes: [{ userId: voter, value: "5", confidence: null }],
      chipLedger: [],
      chipBalances: {},
    },
  })
  expect(await screen.findByRole("button", { name: "Re-vote" })).toBeTruthy()
  expect(screen.queryByRole("button", { name: /Reveal cards|Revealing/ })).toBe(
    null,
  )
  expect(refresh).toHaveBeenCalled()
})

it("stays on the voting phase and reports the error when reveal fails", async () => {
  const table = { ...tables[0], dealerId: ME }
  const voter = members.find((m) => m.userId !== ME)!.userId
  const play = {
    ticketId: tickets[0].id,
    round: { id: "round-1", n: 1, status: "voting" as const },
    votes: [{ userId: voter, value: null, confidence: null }],
    previous: [],
    arguments: [],
    ...emptyChips,
  }
  revealRound.mockResolvedValueOnce({ error: "The round changed" })
  render(
    <LiveTable
      space={space}
      table={table}
      members={members}
      tickets={tickets}
      currentUserId={ME}
      play={play}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Reveal cards" }))
  await waitFor(() => expect(revealRound).toHaveBeenCalled())
  expect(
    await screen.findByRole("button", { name: "Reveal cards" }),
  ).toBeTruthy()
  expect(screen.queryByRole("button", { name: "Re-vote" })).toBe(null)
})
