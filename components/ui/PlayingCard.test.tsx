import { render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import { PlayingCard } from "./PlayingCard"

it.each([
  ["15", "Dragon, 15 hours", "/cards/card-dr-dragon.svg", 2],
  ["2", "2 hours", "/cards/card-2.svg", 0],
  ["1", "Ace, 1 hour", "/cards/card-a.svg", 0],
  [
    "?",
    "Thinking joker: No idea, not counted",
    "/cards/card-joker-thinking.svg",
    0,
  ],
])(
  "renders the art for %s and keeps its label",
  (value, label, src, corners) => {
    const { container } = render(<PlayingCard value={value} size="md" />)
    expect(screen.getByRole("img", { name: label })).toBeVisible()
    expect(container.querySelector("img")).toHaveAttribute("src", src)
    expect(container.querySelectorAll('[class*="corner"]')).toHaveLength(
      corners,
    )
  },
)

it("prints the hours on a counted card but not on a no-value card", () => {
  const { container, rerender } = render(<PlayingCard value="15" />)
  expect(container).toHaveTextContent("15h")
  rerender(<PlayingCard value="2" />)
  expect(container).toHaveTextContent("2h")
  rerender(<PlayingCard value="skip" />)
  expect(container.querySelector('[class*="value"]')).toBeNull()
  expect(container).not.toHaveTextContent("h")
})

it("draws a generated card from the motif tiles for other values", () => {
  const { container } = render(<PlayingCard value="27" />)
  expect(container.querySelector("img")).toBeNull()
  expect(container.querySelector("pattern#g116p")).not.toBeNull()
  expect(screen.getByRole("img", { name: "27 hours" })).toHaveTextContent("27h")
})

it("hides the art on a face-down card", () => {
  const { container } = render(<PlayingCard value="15" state="face-down" />)
  expect(container.querySelector("img")).toBeNull()
  expect(container.querySelector("pattern")).toBeNull()
})
