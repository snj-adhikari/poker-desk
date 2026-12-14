import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { TicketPanel } from "./TicketPanel"

afterEach(cleanup)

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

it("opens the key and the title in a new tab when href is https", () => {
  render(
    <TicketPanel
      ticketKey="MC-18"
      href="https://team.atlassian.net/browse/MC-18"
      title="Planning topic"
    />,
  )
  const key = screen.getByRole("link", { name: "MC-18" })
  const title = screen.getByRole("link", { name: "Planning topic" })
  for (const link of [key, title]) {
    expect(link).toHaveAttribute(
      "href",
      "https://team.atlassian.net/browse/MC-18",
    )
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  }
  expect(
    screen.getByRole("heading", { level: 2, name: "Planning topic" }),
  ).toContainElement(title)
})

it("renders no links without an href", () => {
  render(<TicketPanel ticketKey="MC-18" title="Planning topic" />)
  expect(screen.queryByRole("link")).toBeNull()
  expect(
    screen.getByRole("heading", { level: 2, name: "Planning topic" }),
  ).toBeInTheDocument()
})

it.each([
  "http://team.atlassian.net/browse/MC-18",
  "javascript:alert(1)",
  "/browse/MC-18",
])("renders plain text for a non-https href (%s)", (href) => {
  render(<TicketPanel ticketKey="MC-18" href={href} title="Planning topic" />)
  expect(screen.queryByRole("link")).toBeNull()
  expect(screen.getByText("MC-18")).toBeInTheDocument()
})
