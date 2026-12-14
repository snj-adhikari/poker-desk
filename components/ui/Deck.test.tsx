import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { Deck } from "./Deck"

afterEach(cleanup)

it("offers custom hours without adding custom points", () => {
  const onChange = vi.fn()
  const { rerender } = render(
    <Deck deck="hours" values={["1", "2"]} onChange={onChange} />,
  )
  fireEvent.change(screen.getByLabelText("Custom hours"), {
    target: { value: "4.5" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Use custom" }))
  expect(onChange).toHaveBeenCalledWith("4.5")

  rerender(<Deck deck="fibonacci" values={["1", "2"]} onChange={onChange} />)
  expect(screen.queryByLabelText("Custom hours")).not.toBeInTheDocument()
})
it("adds current hour cards to rooms created with an older deck", () => {
  render(<Deck unit="hours" values={["1", "2", "3", "5"]} />)
  expect(screen.getByRole("radio", { name: "4 hours" })).toBeInTheDocument()
  expect(screen.getByRole("radio", { name: /16 hours$/ })).toBeInTheDocument()
})

it("limits custom hours to 40", () => {
  render(<Deck deck="hours" values={["1"]} />)
  const input = screen.getByLabelText("Custom hours")
  fireEvent.change(input, { target: { value: "41" } })
  expect(screen.getByRole("button", { name: "Use custom" })).toBeDisabled()
  fireEvent.change(input, { target: { value: "40" } })
  expect(screen.getByRole("button", { name: "Use custom" })).toBeEnabled()
})

it("offers the skip card in rooms on an older deck", () => {
  render(<Deck unit="hours" values={["1", "2", "34", "?", "coffee"]} />)
  expect(
    screen.getByRole("radio", {
      name: "Skip: Sitting this one out, not counted",
    }),
  ).toBeInTheDocument()
  expect(screen.getByRole("radio", { name: "34 hours" })).toBeInTheDocument()
})
