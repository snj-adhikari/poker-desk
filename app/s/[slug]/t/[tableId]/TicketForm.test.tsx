import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { TicketForm } from "./TicketForm"

it("submits a manual topic with its optional details", () => {
  const submit = vi.fn()
  render(<TicketForm submitLabel="Add ticket" onSubmit={submit} />)
  fireEvent.change(screen.getByLabelText("Title"), {
    target: { value: "Planning" },
  })
  fireEvent.change(screen.getByLabelText("Details (optional)"), {
    target: { value: "Discuss scope" },
  })
  fireEvent.submit(
    screen.getByRole("button", { name: "Add ticket" }).closest("form")!,
  )
  expect(submit).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "Planning",
      description: "Discuss scope",
    }),
  )
})
