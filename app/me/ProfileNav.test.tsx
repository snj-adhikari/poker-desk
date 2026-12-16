import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

const pathname = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ usePathname: pathname }))
import { ProfileNav } from "./ProfileNav"

afterEach(cleanup)

it("lists one link per section in a labelled nav", () => {
  pathname.mockReturnValue("/me/account")
  render(<ProfileNav />)
  const nav = screen.getByRole("navigation", { name: "Profile sections" })
  const links = nav.querySelectorAll("a")
  expect([...links].map((a) => a.getAttribute("href"))).toEqual([
    "/me/account",
    "/me/chips",
    "/me/stats",
    "/me/charts",
    "/me/spaces",
  ])
})

it("marks only the active section as the current page", () => {
  pathname.mockReturnValue("/me/charts")
  render(<ProfileNav />)
  const current = screen.getAllByRole("link", { current: "page" })
  expect(current).toHaveLength(1)
  expect(current[0]).toHaveTextContent("Charts")
})
