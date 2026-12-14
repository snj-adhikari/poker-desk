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

// --- Connected flow: dialog + auto-import ---

it("opens dialog after message from popup and auto-imports on sprint select", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: "Connect Jira" }, { status: 401 }),
    ) // initial sites check → not connected
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }])) // sites after connected message
    .mockResolvedValueOnce(Response.json([{ id: 1, name: "Board" }])) // boards
    .mockResolvedValueOnce(Response.json([{ id: 2, name: "Sprint" }])) // sprints
    .mockResolvedValueOnce(Response.json([{ key: "PA-1", title: "First" }])) // issues
    .mockResolvedValueOnce(Response.json({ imported: 1, skipped: 0 })) // import
  vi.stubGlobal("fetch", fetcher)

  const popup = { closed: false }
  vi.stubGlobal("open", () => popup)

  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Connect" }))

  // Simulate popup posting connected message
  window.dispatchEvent(
    new MessageEvent("message", {
      data: { jira: "connected" },
      origin: window.location.origin,
    }),
  )

  // Dialog opens with site selector
  await screen.findByRole("option", { name: "Team" })
  fireEvent.change(screen.getByLabelText("Jira site"), {
    target: { value: "site" },
  })
  await screen.findByRole("option", { name: "Board" })
  fireEvent.change(screen.getByLabelText("Board"), { target: { value: "1" } })
  await screen.findByRole("option", { name: "Sprint" })
  fireEvent.change(screen.getByLabelText("Sprint"), {
    target: { value: "2" },
  })
  await waitFor(() =>
    expect(screen.getByText("Imported 1 ticket.")).toBeVisible(),
  )
})

it("auto-imports from entire board when board source selected", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: "Connect Jira" }, { status: 401 }),
    )
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }]))
    .mockResolvedValueOnce(Response.json([{ id: 1, name: "Grooming" }]))
    .mockResolvedValueOnce(Response.json([])) // no sprints
    .mockResolvedValueOnce(Response.json([{ key: "PA-1", title: "First" }]))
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
  fireEvent.change(screen.getByLabelText("Sprint"), {
    target: { value: "board" },
  })
  await screen.findByText("Imported 1 ticket.")
  expect(String(fetcher.mock.calls[4][0])).toContain("source=board")
  expect(JSON.parse(String(fetcher.mock.calls[5][1].body))).toMatchObject({
    cloudId: "site",
    boardId: 1,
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
