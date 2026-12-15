import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

const getSession = vi.hoisted(() => vi.fn())
vi.mock("@/lib/session", () => ({ getSession }))
vi.mock("@/lib/auth", () => ({ configuredProviders: ["google"] }))
const listMySpaces = vi.hoisted(() => vi.fn())
vi.mock("@/lib/spaces/queries", () => ({ listMySpaces }))
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { social: vi.fn() } },
}))
import { roomPath } from "./_components/RoomEntry"
import { HomeContent } from "./_components/HomeContent"

beforeEach(() => {
  getSession.mockResolvedValue(null)
  listMySpaces.mockResolvedValue([])
})
afterEach(cleanup)

it("offers room creation and joining instead of a demo table", async () => {
  render(await HomeContent())

  expect(
    await screen.findByRole("link", { name: "Create room" }),
  ).toHaveAttribute("href", "/create-table")
  expect(screen.queryByRole("link", { name: /demo/i })).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole("button", { name: "Join room" }))
  expect(screen.getByRole("dialog", { name: "Join a room" })).toBeVisible()
  expect(screen.getByLabelText("Room link")).toBeVisible()
})

it("welcomes signed-in users without showing social sign-in", async () => {
  getSession.mockResolvedValue({ user: { name: "Sam", isAnonymous: false } })
  render(await HomeContent())

  expect(
    await screen.findByRole("heading", { name: "Welcome back, Sam" }),
  ).toBeVisible()
  expect(screen.getByRole("link", { name: "Create room" })).toBeVisible()
  expect(screen.getByRole("button", { name: "Join room" })).toBeVisible()
  expect(
    screen.queryByRole("button", { name: /Continue with/ }),
  ).not.toBeInTheDocument()
})

const signedIn = { user: { id: "u1", name: "Sam", isAnonymous: false } }

it("hides My spaces when the user has no spaces", async () => {
  getSession.mockResolvedValue(signedIn)
  render(await HomeContent())

  expect(screen.queryByRole("link", { name: /My spaces/ })).toBeNull()
  expect(listMySpaces).toHaveBeenCalledWith("u1")
})

it("links straight to the only space", async () => {
  getSession.mockResolvedValue(signedIn)
  listMySpaces.mockResolvedValue([{ slug: "harbour" }])
  render(await HomeContent())

  expect(screen.getByRole("link", { name: "My spaces (1)" })).toHaveAttribute(
    "href",
    "/s/harbour",
  )
})

it("links to the spaces page with a count for several spaces", async () => {
  getSession.mockResolvedValue(signedIn)
  listMySpaces.mockResolvedValue([{ slug: "a" }, { slug: "b" }, { slug: "c" }])
  render(await HomeContent())

  expect(screen.getByRole("link", { name: "My spaces (3)" })).toHaveAttribute(
    "href",
    "/spaces",
  )
})

it("does not load spaces for visitors without an account", async () => {
  render(await HomeContent())

  expect(listMySpaces).not.toHaveBeenCalled()
})

it.each([null, { user: { name: "Guest", isAnonymous: true } }])(
  "offers social sign-in to visitors without an account",
  async (session) => {
    getSession.mockResolvedValue(session)
    render(await HomeContent())

    expect(
      await screen.findByRole("button", { name: "Continue with Google" }),
    ).toBeVisible()
    expect(
      screen
        .getByRole("button", { name: "Continue with Google" })
        .querySelector("img"),
    ).toHaveAttribute("alt", "")
  },
)

it("accepts only room links on the current site", () => {
  const origin = "https://poker-desk-pi.vercel.app"
  expect(roomPath(`${origin}/r/abc123`, origin)).toBe("/r/abc123")
  expect(roomPath("/r/abc123", origin)).toBe("/r/abc123")
  expect(roomPath("https://example.com/r/abc123", origin)).toBeUndefined()
  expect(roomPath(`${origin}/spaces`, origin)).toBeUndefined()
})
