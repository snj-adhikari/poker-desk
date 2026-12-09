import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import { TicketPanel } from "./TicketPanel"

it("keeps ticket details collapsed until requested", () => {
  render(
    <TicketPanel
      title="Planning topic"
      description="Discuss the next milestone"
    />,
  )
  const disclosure = screen.getByText("Ticket details").closest("details")
  expect(disclosure).not.toHaveAttribute("open")
  fireEvent.click(screen.getByText("Ticket details"))
  expect(disclosure).toHaveAttribute("open")
  expect(screen.getByText("Discuss the next milestone")).toBeVisible()
})
