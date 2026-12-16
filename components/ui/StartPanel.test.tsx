import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { StartPanel } from "./StartPanel"

afterEach(cleanup)

const people = [
  { id: "sam", name: "Sam", dealer: true },
  { id: "mia", name: "Mia" },
]

it.each([
  [0, "Start an open estimation round"],
  [1, "Start the round with 1 ticket"],
  [5, "Start the round with 5 tickets"],
])("tells the dealer what starts with %i tickets", (count, text) => {
  render(
    <StartPanel
      ticketCount={count}
      people={people}
      isDealer
      onStart={vi.fn()}
    />,
  )
  expect(screen.getByRole("heading", { name: text })).toBeInTheDocument()
})

it("shows the first ticket and who is at the table, with the dealer marked", () => {
  render(
    <StartPanel
      ticketCount={2}
      firstTicket={{ key: "PA-101", title: "Add dark mode" }}
      people={people}
      isDealer
      onStart={vi.fn()}
    />,
  )
  expect(screen.getByText("PA-101")).toBeInTheDocument()
  expect(screen.getByText(/Add dark mode/)).toBeInTheDocument()
  expect(screen.getByText("2 at the table")).toBeInTheDocument()
  expect(screen.getByRole("img", { name: "Mia" })).toBeInTheDocument()
  expect(screen.getByRole("list", { name: "At the table" })).toHaveTextContent(
    "Dealer",
  )
})

it("summarises long tables with a remainder", () => {
  const many = Array.from({ length: 11 }, (_, i) => ({
    id: `p${i}`,
    name: `Player ${i}`,
  }))
  render(
    <StartPanel ticketCount={0} people={many} isDealer onStart={vi.fn()} />,
  )
  expect(screen.getByText("+3 more")).toBeInTheDocument()
})

it("starts the round from a focusable button", () => {
  const onStart = vi.fn()
  render(
    <StartPanel ticketCount={3} people={people} isDealer onStart={onStart} />,
  )
  const button = screen.getByRole("button", { name: "Start ticket" })
  button.focus()
  expect(button).toHaveFocus()
  fireEvent.click(button)
  expect(onStart).toHaveBeenCalledTimes(1)
})

it("labels the button for an open round", () => {
  render(
    <StartPanel ticketCount={0} people={people} isDealer onStart={vi.fn()} />,
  )
  expect(
    screen.getByRole("button", { name: "Start round" }),
  ).toBeInTheDocument()
})

it("has no button for non-dealers and says the dealer will start", () => {
  render(<StartPanel ticketCount={4} people={people} isDealer={false} />)
  expect(screen.queryByRole("button")).not.toBeInTheDocument()
  expect(
    screen.getByRole("heading", {
      name: "The dealer will start the round shortly",
    }),
  ).toBeInTheDocument()
  expect(screen.getByText("4 tickets queued")).toBeInTheDocument()
})

it("announces the loading state and disables the button while starting", () => {
  render(
    <StartPanel
      ticketCount={2}
      people={people}
      isDealer
      starting
      onStart={vi.fn()}
    />,
  )
  expect(screen.getByRole("status")).toHaveTextContent("Starting the round")
  expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite")
  expect(screen.getByRole("button", { name: "Start ticket" })).toBeDisabled()
})

it("keeps an empty polite status region mounted before starting", () => {
  render(
    <StartPanel ticketCount={2} people={people} isDealer onStart={vi.fn()} />,
  )
  expect(screen.getByRole("status")).toBeEmptyDOMElement()
})
