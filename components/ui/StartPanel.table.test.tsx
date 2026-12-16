import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { StartPanel } from "./StartPanel"

afterEach(cleanup)

const table = ["Ana", "Ben", "Cy", "Di", "Eli"].map((name, i) => ({
  id: name.toLowerCase(),
  name,
  dealer: i === 0,
}))
const first = { key: "PA-7", title: "Export to CSV" }

it("shows the dealer a start button and the count to start", () => {
  const onStart = vi.fn()
  render(
    <StartPanel
      ticketCount={4}
      firstTicket={first}
      people={table}
      isDealer
      onStart={onStart}
    />,
  )
  expect(
    screen.getByRole("heading", { name: "Start the round with 4 tickets" }),
  ).toBeInTheDocument()
  screen.getByRole("button", { name: "Start ticket" }).click()
  expect(onStart).toHaveBeenCalledTimes(1)
  const list = screen.getByRole("list", { name: "At the table" })
  expect(within(list).getAllByRole("listitem")).toHaveLength(5)
  expect(within(list).getAllByText("Dealer")).toHaveLength(1)
})

it("shows every player the same table with no way to start", () => {
  render(
    <StartPanel
      ticketCount={4}
      firstTicket={first}
      people={table}
      isDealer={false}
    />,
  )
  expect(screen.queryByRole("button")).not.toBeInTheDocument()
  expect(
    screen.getByRole("heading", {
      name: "The dealer will start the round shortly",
    }),
  ).toBeInTheDocument()
  expect(screen.getByText("4 tickets queued")).toBeInTheDocument()
  expect(screen.getByText("5 at the table")).toBeInTheDocument()
  expect(screen.getByText("PA-7")).toBeInTheDocument()
  expect(screen.getByText(/Export to CSV/)).toBeInTheDocument()
  expect(
    within(screen.getByRole("list", { name: "At the table" })).getAllByText(
      "Dealer",
    ),
  ).toHaveLength(1)
})
