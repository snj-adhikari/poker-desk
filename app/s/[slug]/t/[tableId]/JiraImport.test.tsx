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
})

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
  history.replaceState(null, "", "/")
})

it("lets the dealer select a Jira board and tickets to import", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }]))
    .mockResolvedValueOnce(Response.json([{ id: 1, name: "Board" }]))
    .mockResolvedValueOnce(Response.json([{ id: 2, name: "Sprint" }]))
    .mockResolvedValueOnce(Response.json([{ key: "PA-1", title: "First" }]))
    .mockResolvedValueOnce(Response.json({ imported: 1, skipped: 0 }))
  vi.stubGlobal("fetch", fetcher)
  render(<JiraImport slug="room" tableId="table" />)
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
  await screen.findByRole("checkbox", { name: /PA-1.*First/ })
  fireEvent.click(screen.getByRole("button", { name: "Select all tickets" }))
  fireEvent.click(
    screen.getByRole("button", { name: "Import selected tickets" }),
  )
  await waitFor(() =>
    expect(screen.getByText("Imported 1 ticket.")).toBeVisible(),
  )
})

it("imports selected tickets from the entire chosen board", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }]))
    .mockResolvedValueOnce(Response.json([{ id: 1, name: "Grooming" }]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([{ key: "PA-1", title: "First" }]))
    .mockResolvedValueOnce(Response.json({ imported: 1, skipped: 0 }))
  vi.stubGlobal("fetch", fetcher)
  render(<JiraImport slug="room" tableId="table" />)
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
  fireEvent.click(await screen.findByRole("checkbox", { name: /PA-1.*First/ }))
  fireEvent.click(
    screen.getByRole("button", { name: "Import selected tickets" }),
  )
  await screen.findByText("Imported 1 ticket.")
  expect(String(fetcher.mock.calls[3][0])).toContain("source=board")
  expect(JSON.parse(String(fetcher.mock.calls[4][1].body))).toMatchObject({
    cloudId: "site",
    boardId: 1,
    source: "board",
    keys: ["PA-1"],
  })
})
