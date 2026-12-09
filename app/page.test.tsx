import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

const getSession = vi.hoisted(() => vi.fn())
const redirect = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("redirect")
  }),
)
vi.mock("@/lib/session", () => ({ getSession }))
vi.mock("@/lib/auth", () => ({ configuredProviders: ["google"] }))
vi.mock("next/navigation", () => ({ redirect }))
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { social: vi.fn() } },
}))
import { roomPath } from "./_components/RoomEntry"
import { HomeContent } from "./_components/HomeContent"

beforeEach(() => getSession.mockResolvedValue(null))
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

it("redirects older callback errors from home to sign in", async () => {
  await expect(HomeContent({ error: "account_not_linked" })).rejects.toThrow(
    "redirect",
  )
  expect(redirect).toHaveBeenCalledWith("/sign-in?error=account_not_linked")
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
