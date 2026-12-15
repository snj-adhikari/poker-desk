import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { NavBar } from "./NavBar"
import { demoTableHref } from "@/lib/mock"

vi.mock("./AppearancePicker", () => ({
  AccentPicker: () => <button>Accent</button>,
  ThemePicker: () => <button>Theme</button>,
}))
vi.mock("./ModeToggle", () => ({ ModeToggle: () => <button>Mode</button> }))

afterEach(cleanup)

it("links to the public demo", () => {
  render(<NavBar />)

  expect(screen.getByRole("link", { name: "See demo" })).toHaveAttribute(
    "href",
    demoTableHref,
  )
})

it("places the account controls last, after the mode toggle", () => {
  render(<NavBar account={<a href="/sign-in">Sign in</a>} />)

  const labels = within(screen.getByRole("banner"))
    .getAllByRole("link")
    .concat(within(screen.getByRole("banner")).getAllByRole("button"))
    .sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    )
    .map((el) => el.textContent)
  expect(labels.slice(-5)).toEqual([
    "See demo",
    "Theme",
    "Accent",
    "Mode",
    "Sign in",
  ])
})

it("does not link the standalone design export to app routes", () => {
  render(<NavBar links={false} />)

  expect(
    screen.queryByRole("link", { name: "See demo" }),
  ).not.toBeInTheDocument()
})

it("renders the primary links inside the main navigation", () => {
  render(<NavBar primary={<a href="/spaces">My spaces</a>} />)

  expect(
    within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", {
      name: "My spaces",
    }),
  ).toBeVisible()
})
