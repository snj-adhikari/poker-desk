import { render, screen, within } from "@testing-library/react"
import { expect, it } from "vitest"
import { FeltTable } from "./FeltTable"

it("shows the dealer and players around the table with their voting state", () => {
  render(
    <FeltTable
      seats={[
        { id: "sam", name: "Sam", host: true, state: "voted" },
        { id: "mia", name: "Mia", state: "thinking" },
      ]}
    >
      Pick a card
    </FeltTable>,
  )

  const table = screen.getByRole("region", { name: "Table" })
  expect(within(table).getByText("Pick a card")).toBeInTheDocument()
  expect(within(table).getByText("Dealer")).toBeInTheDocument()
  expect(within(table).getByText("Sam")).toBeInTheDocument()
  expect(within(table).getByText("Voted")).toBeInTheDocument()
  expect(within(table).getByText("Mia")).toBeInTheDocument()
  expect(within(table).getByText("Thinking")).toBeInTheDocument()
})
