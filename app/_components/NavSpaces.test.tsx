import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  listMySpaces: vi.fn(),
  pathname: vi.fn(),
}))
vi.mock("@/lib/session", () => ({ getSession: mocks.getSession }))
vi.mock("@/lib/spaces/queries", () => ({ listMySpaces: mocks.listMySpaces }))
vi.mock("next/navigation", () => ({ usePathname: mocks.pathname }))

import { NavSpaces } from "./NavSpaces"

beforeEach(() => {
  mocks.pathname.mockReturnValue("/")
  mocks.getSession.mockResolvedValue({
    user: { id: "u1", isAnonymous: false },
  })
  mocks.listMySpaces.mockResolvedValue([])
})
afterEach(cleanup)

it.each([null, { user: { id: "g", isAnonymous: true } }])(
  "is hidden unless signed in",
  async (session) => {
    mocks.getSession.mockResolvedValue(session)
    render((await NavSpaces()) ?? <></>)

    expect(screen.queryByRole("link")).toBeNull()
    expect(mocks.listMySpaces).not.toHaveBeenCalled()
  },
)

it("says My space and links to it when there is exactly one", async () => {
  mocks.listMySpaces.mockResolvedValue([{ slug: "harbour" }])
  render(await NavSpaces())

  expect(screen.getByRole("link", { name: "My space" })).toHaveAttribute(
    "href",
    "/s/harbour",
  )
})

it("says My spaces and links to the list otherwise", async () => {
  mocks.listMySpaces.mockResolvedValue([{ slug: "a" }, { slug: "b" }])
  render(await NavSpaces())

  expect(screen.getByRole("link", { name: "My spaces" })).toHaveAttribute(
    "href",
    "/spaces",
  )
})

it("marks the link current on the spaces pages only", async () => {
  mocks.listMySpaces.mockResolvedValue([{ slug: "a" }, { slug: "b" }])
  mocks.pathname.mockReturnValue("/spaces")
  const { unmount } = render(await NavSpaces())
  expect(screen.getByRole("link", { name: "My spaces" })).toHaveAttribute(
    "aria-current",
    "page",
  )
  unmount()

  mocks.pathname.mockReturnValue("/create-table")
  render(await NavSpaces())
  expect(screen.getByRole("link", { name: "My spaces" })).not.toHaveAttribute(
    "aria-current",
  )
})
