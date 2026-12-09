import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { NavBar } from "./NavBar"
import { demoTableHref } from "@/lib/mock"

vi.mock("./AppearancePicker", () => ({
  AccentPicker: () => null,
  ThemePicker: () => null,
}))
vi.mock("./ModeToggle", () => ({ ModeToggle: () => null }))

afterEach(cleanup)

it("offers the public demo next to the account controls", () => {
  render(<NavBar account={<a href="/sign-in">Sign in</a>} />)

  const demo = screen.getByRole("link", { name: "See demo" })
  expect(demo).toHaveAttribute("href", demoTableHref)
  expect(demo.parentElement).toContainElement(
    screen.getByRole("link", { name: "Sign in" }),
  )
})

it("does not link the standalone design export to app routes", () => {
  render(<NavBar links={false} />)

  expect(
    screen.queryByRole("link", { name: "See demo" }),
  ).not.toBeInTheDocument()
})
