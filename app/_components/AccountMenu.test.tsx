import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { AccountMenu } from "./AccountMenu"

const push = vi.fn()
const refresh = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }))
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string
    children: React.ReactNode
  } & React.HTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

const signOut = vi.hoisted(() => vi.fn())
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut } }))

afterEach(() => {
  cleanup()
  push.mockReset()
  refresh.mockReset()
  signOut.mockReset()
})

function renderMenu() {
  return render(<AccountMenu name="Ada Lovelace" avatarSeed="seed1" />)
}

it("renders a closed trigger button with aria-expanded false", () => {
  renderMenu()
  const btn = screen.getByRole("button", { name: /account menu/i })
  expect(btn).toHaveAttribute("aria-expanded", "false")
  expect(screen.queryByRole("menu")).toBeNull()
})

it("opens the menu on click and shows name, Spaces, Me, Sign out", () => {
  renderMenu()
  fireEvent.click(screen.getByRole("button", { name: /account menu/i }))
  expect(screen.getByRole("menu")).toBeInTheDocument()
  expect(screen.getByText("Ada Lovelace")).toBeInTheDocument()
  expect(screen.getByRole("menuitem", { name: /spaces/i })).toBeInTheDocument()
  expect(screen.getByRole("menuitem", { name: /^me$/i })).toBeInTheDocument()
  expect(
    screen.getByRole("menuitem", { name: /sign out/i }),
  ).toBeInTheDocument()
})

it("closes on Escape and returns focus to trigger", () => {
  renderMenu()
  const trigger = screen.getByRole("button", { name: /account menu/i })
  fireEvent.click(trigger)
  expect(screen.getByRole("menu")).toBeInTheDocument()
  fireEvent.keyDown(document, { key: "Escape" })
  expect(screen.queryByRole("menu")).toBeNull()
  expect(document.activeElement).toBe(trigger)
})

it("closes on outside mousedown", () => {
  renderMenu()
  fireEvent.click(screen.getByRole("button", { name: /account menu/i }))
  fireEvent.mouseDown(document.body)
  expect(screen.queryByRole("menu")).toBeNull()
})

it("closes when a menu link is clicked", () => {
  renderMenu()
  fireEvent.click(screen.getByRole("button", { name: /account menu/i }))
  fireEvent.click(screen.getByRole("menuitem", { name: /spaces/i }))
  expect(screen.queryByRole("menu")).toBeNull()
})

it("sets aria-expanded true when open", () => {
  renderMenu()
  const trigger = screen.getByRole("button", { name: /account menu/i })
  fireEvent.click(trigger)
  expect(trigger).toHaveAttribute("aria-expanded", "true")
})

it("collapses when the trigger is clicked again", () => {
  renderMenu()
  const trigger = screen.getByRole("button", { name: /account menu/i })
  fireEvent.click(trigger)
  fireEvent.click(trigger)
  expect(screen.queryByRole("menu")).toBeNull()
  expect(trigger).toHaveAttribute("aria-expanded", "false")
})
