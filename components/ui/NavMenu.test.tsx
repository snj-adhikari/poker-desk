import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { NavMenu } from "./NavMenu"

afterEach(cleanup)

function renderMenu() {
  return render(
    <div>
      <NavMenu>
        <a href="/demo">See demo</a>
        <button type="button">Inner</button>
      </NavMenu>
      <button type="button">Outside</button>
    </div>,
  )
}

const burger = () => screen.getByRole("button", { name: "Menu" })

it("starts collapsed and links the button to the panel", () => {
  renderMenu()
  const panel = screen.getByRole("link", { name: "See demo" }).parentElement!
  expect(burger()).toHaveAttribute("aria-expanded", "false")
  expect(burger()).toHaveAttribute("aria-controls", panel.id)
  expect(panel).toHaveAttribute("data-open", "false")
})

it("opens and closes from the button", () => {
  renderMenu()
  fireEvent.click(burger())
  expect(burger()).toHaveAttribute("aria-expanded", "true")
  expect(
    screen.getByRole("link", { name: "See demo" }).parentElement,
  ).toHaveAttribute("data-open", "true")
  fireEvent.click(burger())
  expect(burger()).toHaveAttribute("aria-expanded", "false")
})

it("closes on Escape and returns focus to the button", () => {
  renderMenu()
  fireEvent.click(burger())
  screen.getByRole("button", { name: "Inner" }).focus()
  fireEvent.keyDown(document, { key: "Escape" })
  expect(burger()).toHaveAttribute("aria-expanded", "false")
  expect(document.activeElement).toBe(burger())
})

it("closes on outside mousedown but not on inside mousedown", () => {
  renderMenu()
  fireEvent.click(burger())
  fireEvent.mouseDown(screen.getByRole("button", { name: "Inner" }))
  expect(burger()).toHaveAttribute("aria-expanded", "true")
  fireEvent.mouseDown(screen.getByRole("button", { name: "Outside" }))
  expect(burger()).toHaveAttribute("aria-expanded", "false")
})

it("closes when a link inside is followed", () => {
  renderMenu()
  fireEvent.click(burger())
  fireEvent.click(screen.getByRole("link", { name: "See demo" }))
  expect(burger()).toHaveAttribute("aria-expanded", "false")
})

it("leaves Escape to an expanded section inside the panel", () => {
  render(
    <NavMenu>
      <button type="button" aria-expanded="true">
        Account
      </button>
    </NavMenu>,
  )
  fireEvent.click(burger())
  fireEvent.keyDown(document, { key: "Escape" })
  expect(burger()).toHaveAttribute("aria-expanded", "true")
})
