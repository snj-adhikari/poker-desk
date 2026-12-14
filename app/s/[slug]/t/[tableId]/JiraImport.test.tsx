import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
import { JiraImport } from "./JiraImport"

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  history.replaceState(null, "", "/")
})

// --- Popup handshake ---

it("relays jira=connected to opener and closes when in popup context", async () => {
  history.replaceState(null, "", "/?jira=connected")
  const postMessage = vi.fn()
  vi.stubGlobal("opener", { postMessage })
  vi.spyOn(window, "close").mockImplementation(() => {})
  vi.stubGlobal("fetch", vi.fn())
  render(<JiraImport slug="room" tableId="table" />)
  await waitFor(() =>
    expect(postMessage).toHaveBeenCalledWith(
      { jira: "connected", reason: null, detail: null },
      window.location.origin,
    ),
  )
  expect(window.close).toHaveBeenCalled()
})

it("relays jira=error with reason and detail to opener", async () => {
  history.replaceState(
    null,
    "",
    "/?jira=error&reason=token&detail=invalid_client",
  )
  const postMessage = vi.fn()
  vi.stubGlobal("opener", { postMessage })
  vi.spyOn(window, "close").mockImplementation(() => {})
  vi.stubGlobal("fetch", vi.fn())
  render(<JiraImport slug="room" tableId="table" />)
  await waitFor(() =>
    expect(postMessage).toHaveBeenCalledWith(
      { jira: "error", reason: "token", detail: "invalid_client" },
      window.location.origin,
    ),
  )
  expect(window.close).toHaveBeenCalled()
})

it("does not fetch sites when in popup context", async () => {
  history.replaceState(null, "", "/?jira=connected")
  const postMessage = vi.fn()
  vi.stubGlobal("opener", { postMessage })
  vi.spyOn(window, "close").mockImplementation(() => {})
  const fetch = vi.fn()
  vi.stubGlobal("fetch", fetch)
  render(<JiraImport slug="room" tableId="table" />)
  await waitFor(() => expect(postMessage).toHaveBeenCalled())
  expect(fetch).not.toHaveBeenCalled()
})

// --- Popup blocked ---

it("shows blocked error when window.open returns null", async () => {
  vi.stubGlobal("open", () => null)
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({ error: "Connect Jira" }, { status: 401 }),
      ),
  )
  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Connect" }))
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Pop-ups are blocked",
  )
})

// --- Fallback: error from URL in normal (non-popup) context ---

it("explains an unsuccessful Jira authorisation", async () => {
  history.replaceState(null, "", "/?jira=error")
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({ error: "Connect Jira" }, { status: 401 }),
      ),
  )
  render(<JiraImport slug="room" tableId="table" />)
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Jira connection was not completed",
  )
})

// --- Connected flow: dialog + card picker ---

it("opens dialog, shows ticket cards after sprint select, imports on click", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: "Connect Jira" }, { status: 401 }),
    )
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }]))
    .mockResolvedValueOnce(Response.json([{ id: 1, name: "Board" }]))
    .mockResolvedValueOnce(Response.json([{ id: 2, name: "Sprint" }]))
    .mockResolvedValueOnce(
      Response.json([
        {
          key: "PA-1",
          title: "First",
          status: "To Do",
          assignee: null,
          points: null,
        },
      ]),
    )
    .mockResolvedValueOnce(Response.json({ imported: 1, skipped: 0 }))
  vi.stubGlobal("fetch", fetcher)

  const popup = { closed: false }
  vi.stubGlobal("open", () => popup)

  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Connect" }))

  window.dispatchEvent(
    new MessageEvent("message", {
      data: { jira: "connected" },
      origin: window.location.origin,
    }),
  )

  await screen.findByRole("option", { name: "Team" })
  fireEvent.change(screen.getByLabelText("Jira site"), {
    target: { value: "site" },
  })
  await screen.findByRole("option", { name: "Board" })
  fireEvent.change(screen.getByLabelText("Board"), { target: { value: "1" } })
  await screen.findByRole("option", { name: "Sprint" })
  fireEvent.change(screen.getByLabelText("Ticket list"), {
    target: { value: "2" },
  })

  await screen.findByText("PA-1")
  fireEvent.click(screen.getByRole("button", { name: /Import 1 ticket/ }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(6))
  const importCall = fetcher.mock.calls[5]
  expect(JSON.parse(String(importCall[1].body))).toMatchObject({
    keys: ["PA-1"],
    source: "sprint",
    sprintId: 2,
  })
})

it("shows ticket cards for entire board source", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: "Connect Jira" }, { status: 401 }),
    )
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }]))
    .mockResolvedValueOnce(Response.json([{ id: 1, name: "Grooming" }]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(
      Response.json([
        {
          key: "PA-1",
          title: "First",
          status: "In Progress",
          assignee: "Alice",
          points: 3,
        },
      ]),
    )
    .mockResolvedValueOnce(Response.json({ imported: 1, skipped: 0 }))
  vi.stubGlobal("fetch", fetcher)
  vi.stubGlobal("open", () => ({ closed: false }))

  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Connect" }))
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { jira: "connected" },
      origin: window.location.origin,
    }),
  )
  await screen.findByRole("option", { name: "Team" })
  fireEvent.change(screen.getByLabelText("Jira site"), {
    target: { value: "site" },
  })
  await screen.findByRole("option", { name: "Grooming" })
  fireEvent.change(screen.getByLabelText("Board"), { target: { value: "1" } })
  await screen.findByRole("option", { name: "All board tickets" })
  fireEvent.change(screen.getByLabelText("Ticket list"), {
    target: { value: "board" },
  })

  await screen.findByText("PA-1")
  expect(String(fetcher.mock.calls[4][0])).toContain("source=board")
  fireEvent.click(screen.getByRole("button", { name: /Import 1 ticket/ }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(6))
  expect(JSON.parse(String(fetcher.mock.calls[5][1].body))).toMatchObject({
    source: "board",
    keys: ["PA-1"],
  })
})

it("shows Pick tickets button when already connected on page load", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json([{ id: "site", name: "Team" }])),
  )
  render(<JiraImport slug="room" tableId="table" />)
  expect(
    await screen.findByRole("button", { name: "Pick tickets" }),
  ).toBeVisible()
})

// --- Smart defaults ---

it("applies default site when driveau is in the site list", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json([{ id: "s1", name: "driveau" }]))
      .mockResolvedValue(Response.json([])),
  )
  render(<JiraImport slug="room" tableId="table" />)
  await screen.findByRole("button", { name: "Pick tickets" })
  fireEvent.click(screen.getByRole("button", { name: "Pick tickets" }))
  await waitFor(() =>
    expect(
      (screen.getByLabelText("Jira site") as HTMLSelectElement).value,
    ).toBe("s1"),
  )
})

it("does not apply default when option is missing", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json([{ id: "s1", name: "Other Corp" }]))
      .mockResolvedValue(Response.json([])),
  )
  render(<JiraImport slug="room" tableId="table" />)
  await screen.findByRole("button", { name: "Pick tickets" })
  fireEvent.click(screen.getByRole("button", { name: "Pick tickets" }))
  await waitFor(() =>
    expect(
      (screen.getByLabelText("Jira site") as HTMLSelectElement).value,
    ).toBe(""),
  )
})

it("respects manual site change and does not revert to default", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json([
          { id: "s1", name: "driveau" },
          { id: "s2", name: "Other Corp" },
        ]),
      )
      .mockResolvedValue(Response.json([])),
  )
  render(<JiraImport slug="room" tableId="table" />)
  await screen.findByRole("button", { name: "Pick tickets" })
  fireEvent.click(screen.getByRole("button", { name: "Pick tickets" }))
  const siteSelect = await screen.findByLabelText("Jira site")
  fireEvent.change(siteSelect, { target: { value: "s2" } })
  await waitFor(() =>
    expect((siteSelect as HTMLSelectElement).value).toBe("s2"),
  )
})

// --- Select all / clear all ---

it("selects all and clears all cards", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: "Connect Jira" }, { status: 401 }),
    )
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }]))
    .mockResolvedValueOnce(Response.json([{ id: 1, name: "Board" }]))
    .mockResolvedValueOnce(Response.json([{ id: 2, name: "Sprint" }]))
    .mockResolvedValueOnce(
      Response.json([
        {
          key: "PA-1",
          title: "First",
          status: null,
          assignee: null,
          points: null,
        },
        {
          key: "PA-2",
          title: "Second",
          status: null,
          assignee: null,
          points: null,
        },
      ]),
    )
  vi.stubGlobal("fetch", fetcher)
  vi.stubGlobal("open", () => ({ closed: false }))

  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Connect" }))
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { jira: "connected" },
      origin: window.location.origin,
    }),
  )
  await screen.findByRole("option", { name: "Team" })
  fireEvent.change(screen.getByLabelText("Jira site"), {
    target: { value: "site" },
  })
  await screen.findByRole("option", { name: "Board" })
  fireEvent.change(screen.getByLabelText("Board"), { target: { value: "1" } })
  await screen.findByRole("option", { name: "Sprint" })
  fireEvent.change(screen.getByLabelText("Ticket list"), {
    target: { value: "2" },
  })

  await screen.findByText("PA-1")
  expect(screen.getByText("2 selected")).toBeVisible()

  fireEvent.click(screen.getByRole("button", { name: "Clear all" }))
  await waitFor(() =>
    expect(screen.queryByText("2 selected")).not.toBeInTheDocument(),
  )
  expect(screen.getByText("0 selected")).toBeVisible()

  fireEvent.click(screen.getByRole("button", { name: "Select all" }))
  await waitFor(() => expect(screen.getByText("2 selected")).toBeVisible())
})

// --- Dealer-only enforcement is server-side (import route checks dealer + status=open) ---
it("renders without crashing", () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({ error: "Connect Jira" }, { status: 401 }),
      ),
  )
  render(<JiraImport slug="room" tableId="table" />)
  expect(screen.getByText("Jira tickets")).toBeInTheDocument()
})
