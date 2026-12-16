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

it("has no button for non-dealers and says the dealer will start below the summary", () => {
  render(<StartPanel ticketCount={4} people={people} isDealer={false} />)
  expect(screen.queryByRole("button")).not.toBeInTheDocument()
  const waiting = screen.getByText("The dealer will start the round shortly")
  const heading = screen.getByRole("heading", { name: "4 tickets queued" })
  expect(
    heading.compareDocumentPosition(waiting) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
})

it("puts the summary above the start button", () => {
  render(
    <StartPanel
      ticketCount={2}
      firstTicket={{ key: "PA-1", title: "Add dark mode" }}
      people={people}
      isDealer
      onStart={vi.fn()}
    />,
  )
  const button = screen.getByRole("button", { name: "Start ticket" })
  for (const el of [
    screen.getByRole("heading", { name: "Start the round with 2 tickets" }),
    screen.getByText("PA-1"),
    screen.getByRole("list", { name: "At the table" }),
  ])
    expect(
      el.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
})

it("focuses the start button for the dealer", () => {
  render(
    <StartPanel ticketCount={2} people={people} isDealer onStart={vi.fn()} />,
  )
  expect(screen.getByRole("button", { name: "Start ticket" })).toHaveFocus()
})

it("announces the loading state and keeps the button focused while starting", () => {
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
  const button = screen.getByRole("button", { name: "Start ticket" })
  expect(button).toHaveAttribute("aria-disabled", "true")
  expect(button).toHaveFocus()
})

it("ignores clicks while starting", () => {
  const onStart = vi.fn()
  render(
    <StartPanel
      ticketCount={2}
      people={people}
      isDealer
      starting
      onStart={onStart}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Start ticket" }))
  expect(onStart).not.toHaveBeenCalled()
})

it("keeps an empty polite status region mounted before starting", () => {
  render(
    <StartPanel ticketCount={2} people={people} isDealer onStart={vi.fn()} />,
  )
  expect(screen.getByRole("status")).toBeEmptyDOMElement()
})
