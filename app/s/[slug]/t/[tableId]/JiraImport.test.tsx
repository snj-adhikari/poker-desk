import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
const refresh = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }))
import { JiraImport } from "./JiraImport"

afterEach(() => {
  cleanup()
  refresh.mockReset()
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
  expect(screen.getByText(/2 selected/)).toBeVisible()

  fireEvent.click(screen.getByRole("button", { name: "Clear all" }))
  await waitFor(() =>
    expect(screen.queryByText(/2 selected/)).not.toBeInTheDocument(),
  )
  expect(screen.getByText(/0 selected/)).toBeVisible()

  fireEvent.click(screen.getByRole("button", { name: "Select all" }))
  await waitFor(() => expect(screen.getByText(/2 selected/)).toBeVisible())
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

it("nests subtasks under a collapsed disclosure, links the key and imports only the parent", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }]))
    .mockResolvedValueOnce(Response.json([{ id: 1, name: "Board" }]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(
      Response.json([
        {
          key: "PA-1",
          title: "Parent",
          status: "In Progress",
          statusCategory: "indeterminate",
          assignee: "Sam Lee",
          points: 1,
          url: "https://team.atlassian.net/browse/PA-1",
          subtasks: [
            {
              key: "PA-2",
              title: "Child",
              status: "To Do",
              statusCategory: "new",
              assignee: null,
              url: "https://team.atlassian.net/browse/PA-2",
            },
          ],
        },
      ]),
    )
    .mockResolvedValueOnce(Response.json({ imported: 1, skipped: 0 }))
  vi.stubGlobal("fetch", fetcher)
  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  fireEvent.change(screen.getByLabelText("Jira site"), {
    target: { value: "site" },
  })
  await screen.findByRole("option", { name: "Board" })
  fireEvent.change(screen.getByLabelText("Board"), { target: { value: "1" } })
  await screen.findByRole("option", { name: "All board tickets" })
  fireEvent.change(screen.getByLabelText("Ticket list"), {
    target: { value: "board" },
  })

  const link = await screen.findByRole("link", { name: "PA-1" })
  expect(link).toHaveAttribute("target", "_blank")
  expect(link).toHaveAttribute("rel", "noopener noreferrer")
  expect(link).toHaveAttribute("href", "https://team.atlassian.net/browse/PA-1")
  expect(screen.getByText("In Progress")).toBeInTheDocument()
  expect(screen.getByText("Sam Lee")).toBeInTheDocument()
  expect(screen.getByText("1 pt")).toBeInTheDocument()
  expect(screen.getByText("Unassigned")).toBeInTheDocument()
  expect(screen.getByText("To Do")).toBeInTheDocument()

  const toggle = screen.getByRole("button", { name: /1 subtask/ })
  expect(toggle).toHaveAttribute("aria-expanded", "false")
  expect(screen.queryByText("Child")).not.toBeVisible()
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute("aria-expanded", "true")
  expect(screen.getByText("Child")).toBeVisible()
  expect(screen.getAllByRole("checkbox")).toHaveLength(1)

  fireEvent.click(screen.getByRole("checkbox"))
  fireEvent.click(screen.getByRole("checkbox"))
  fireEvent.click(screen.getByRole("button", { name: /Import 1 ticket/ }))
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(5))
  expect(JSON.parse(String(fetcher.mock.calls[4][1].body)).keys).toEqual([
    "PA-1",
  ])
})

it("defaults the ticket list to MC Tech Grooming with one request after the sites list", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "DriveAU" }]))
    .mockResolvedValueOnce(
      Response.json({
        boards: [{ id: 1, name: "Marketplace Consumer board" }],
        board: 1,
        sprints: [
          { id: 5, name: "MC Backlog Grooming" },
          { id: 6, name: "mc TECH grooming" },
        ],
        sprint: 6,
        issues: [],
      }),
    )
  vi.stubGlobal("fetch", fetcher)
  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  await waitFor(() =>
    expect(
      (screen.getByLabelText("Ticket list") as HTMLSelectElement).value,
    ).toBe("6"),
  )
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(String(fetcher.mock.calls[1][0])).toContain("kind=defaults")
})

it("does not refetch boards when switching back to a site", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json([
        { id: "a", name: "A" },
        { id: "b", name: "B" },
      ]),
    )
    .mockImplementation(async () => Response.json([{ id: 1, name: "Board" }]))
  vi.stubGlobal("fetch", fetcher)
  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  const siteSelect = await screen.findByLabelText("Jira site")
  for (const id of ["a", "b", "a"]) {
    fireEvent.change(siteSelect, { target: { value: id } })
    await screen.findByRole("option", { name: "Board" })
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull())
  }
  expect(fetcher).toHaveBeenCalledTimes(3)
})

it("shows 6 tickets and selects only those 6 by default for the MC Tech Grooming shape", async () => {
  const card = (key: string, subtasks: unknown[] = []) => ({
    key,
    title: `${key} title`,
    status: "To Do",
    assignee: null,
    points: null,
    url: `https://team.atlassian.net/browse/${key}`,
    subtasks,
  })
  const cards = [
    card("MC-1860"),
    card("MC-1273"),
    card("MC-2244"),
    card("MC-2293"),
    card("MC-2297"),
    card("MC-2370", [
      {
        key: "MC-2371",
        title: "Dev",
        status: "To Do",
        type: "Dev subtask",
        url: "https://team.atlassian.net/browse/MC-2371",
      },
      {
        key: "MC-2372",
        title: "QA",
        status: "To Do",
        type: "QA subtask",
        url: "https://team.atlassian.net/browse/MC-2372",
      },
    ]),
  ]
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json([{ id: "s", name: "driveau" }]))
      .mockResolvedValueOnce(
        Response.json({
          boards: [{ id: 1, name: "Marketplace Consumer board" }],
          board: 1,
          sprints: [{ id: 7, name: "MC Tech Grooming" }],
          sprint: 7,
          issues: cards,
        }),
      ),
  )
  render(<JiraImport slug="room" tableId="table" />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  expect(await screen.findByText(/6 tickets · 6 selected/)).toBeInTheDocument()
  expect(screen.getAllByRole("checkbox")).toHaveLength(6)
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(6)
  fireEvent.click(screen.getByRole("button", { name: /2 subtasks/ }))
  expect(screen.getByText("QA subtask")).toBeVisible()
  expect(screen.getByText("Dev subtask")).toBeVisible()
})

it("shows an accessible loading status while fetching and disables dependent controls", async () => {
  let resolveBoards: (r: Response) => void = () => {}
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json([{ id: "site", name: "Team" }]))
    .mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveBoards = resolve
      }),
    )
  vi.stubGlobal("fetch", fetcher)
  render(<JiraImport slug="room" tableId="table" />)
  expect(screen.getByRole("status")).toHaveTextContent(
    "Checking Jira connection",
  )
  expect(screen.queryByRole("button", { name: "Connect" })).toBeNull()

  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  fireEvent.change(screen.getByLabelText("Jira site"), {
    target: { value: "site" },
  })
  const status = await screen.findByRole("status")
  expect(status).toHaveTextContent("Loading boards")
  expect(status).toHaveAttribute("aria-live", "polite")
  expect(screen.getByLabelText("Jira site")).toBeDisabled()

  resolveBoards(Response.json([{ id: 1, name: "Board" }]))
  await screen.findByRole("option", { name: "Board" })
  await waitFor(() => expect(screen.queryByRole("status")).toBeNull())
  expect(screen.getByLabelText("Jira site")).toBeEnabled()
})

it("shows a loading status after the connect popup reports success", async () => {
  let resolveSites: (r: Response) => void = () => {}
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: "Connect Jira" }, { status: 401 }),
    )
    .mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        resolveSites = resolve
      }),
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
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Connecting to Jira",
  )
  resolveSites(Response.json([{ id: "site", name: "Team" }]))
  await screen.findByRole("option", { name: "Team" })
  await waitFor(() => expect(screen.queryByRole("status")).toBeNull())
})

function stubPicker(importResponse: () => Promise<Response>) {
  const card = (key: string) => ({
    key,
    title: `${key} title`,
    status: "To Do",
    assignee: null,
    points: null,
    url: `https://team.atlassian.net/browse/${key}`,
    subtasks: [],
  })
  const fetcher = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    void init
    const url = String(input)
    if (url.startsWith("/api/jira/import")) return importResponse()
    if (url.includes("kind=sites"))
      return Promise.resolve(Response.json([{ id: "s", name: "driveau" }]))
    if (url.includes("kind=defaults"))
      return Promise.resolve(
        Response.json({
          boards: [{ id: 1, name: "Marketplace Consumer board" }],
          board: 1,
          sprints: [{ id: 7, name: "MC Tech Grooming" }],
          sprint: 7,
          issues: [card("MC-1"), card("MC-2")],
        }),
      )
    if (url.includes("kind=boards"))
      return Promise.resolve(
        Response.json([{ id: 1, name: "Marketplace Consumer board" }]),
      )
    if (url.includes("kind=sprints"))
      return Promise.resolve(
        Response.json([{ id: 7, name: "MC Tech Grooming" }]),
      )
    return Promise.resolve(Response.json([card("MC-1"), card("MC-2")]))
  })
  vi.stubGlobal("fetch", fetcher)
  return fetcher
}

function importBody(fetcher: ReturnType<typeof stubPicker>) {
  const call = fetcher.mock.calls.find(([u]) =>
    String(u).startsWith("/api/jira/import"),
  )
  return JSON.parse(String(call?.[1]?.body))
}

it("imports straight away in add mode when the room has no tickets", async () => {
  const fetcher = stubPicker(() => Promise.resolve(Response.json({})))
  render(<JiraImport slug="room" tableId="table" ticketCount={0} />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  fireEvent.click(
    await screen.findByRole("button", { name: "Import 2 tickets" }),
  )
  await waitFor(() => expect(refresh).toHaveBeenCalled())
  expect(screen.queryByText("Replace the round or add to it?")).toBeNull()
  expect(importBody(fetcher).mode).toBe("add")
})

it("asks to replace or add when the room already has tickets", async () => {
  const fetcher = stubPicker(() => Promise.resolve(Response.json({})))
  render(<JiraImport slug="room" tableId="table" ticketCount={48} />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  fireEvent.click(
    await screen.findByRole("button", { name: "Import 2 tickets" }),
  )
  expect(
    await screen.findByText("Replace the round or add to it?"),
  ).toBeInTheDocument()
  expect(
    fetcher.mock.calls.some(([u]) => String(u).startsWith("/api/jira/import")),
  ).toBe(false)
  fireEvent.click(screen.getByRole("button", { name: "Replace round" }))
  await waitFor(() => expect(refresh).toHaveBeenCalled())
  expect(importBody(fetcher)).toMatchObject({
    mode: "replace",
    keys: ["MC-1", "MC-2"],
  })
})

it("sends add mode from the Add to round choice", async () => {
  const fetcher = stubPicker(() => Promise.resolve(Response.json({})))
  render(<JiraImport slug="room" tableId="table" ticketCount={3} />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  fireEvent.click(
    await screen.findByRole("button", { name: "Import 2 tickets" }),
  )
  fireEvent.click(await screen.findByRole("button", { name: "Add to round" }))
  await waitFor(() => expect(refresh).toHaveBeenCalled())
  expect(importBody(fetcher).mode).toBe("add")
})

it("cancelling the popup does not import", async () => {
  const fetcher = stubPicker(() => Promise.resolve(Response.json({})))
  render(<JiraImport slug="room" tableId="table" ticketCount={3} />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  fireEvent.click(
    await screen.findByRole("button", { name: "Import 2 tickets" }),
  )
  const title = await screen.findByText("Replace the round or add to it?")
  const closeButtons = screen.getAllByRole("button", { name: "Close" })
  fireEvent.click(closeButtons[closeButtons.length - 1])
  await waitFor(() => expect(title).not.toBeInTheDocument())
  expect(
    fetcher.mock.calls.some(([u]) => String(u).startsWith("/api/jira/import")),
  ).toBe(false)
  expect(refresh).not.toHaveBeenCalled()
})

it("blocks the page with a polite status while importing, until the refresh settles", async () => {
  let finish: (r: Response) => void = () => {}
  stubPicker(
    () =>
      new Promise<Response>((resolve) => {
        finish = resolve
      }),
  )
  render(<JiraImport slug="room" tableId="table" ticketCount={0} />)
  fireEvent.click(await screen.findByRole("button", { name: "Pick tickets" }))
  fireEvent.click(
    await screen.findByRole("button", { name: "Import 2 tickets" }),
  )
  const status = await screen.findByRole("status")
  expect(status).toHaveTextContent("Importing tickets")
  expect(status).toHaveAttribute("aria-live", "polite")
  finish(Response.json({}))
  await waitFor(() => expect(refresh).toHaveBeenCalled())
  await waitFor(() => expect(screen.queryByRole("status")).toBeNull())
})
