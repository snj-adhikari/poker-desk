import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { Deck } from "./Deck"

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
