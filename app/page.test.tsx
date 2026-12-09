import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"

vi.mock("@/lib/auth", () => ({ configuredProviders: [] }))
import { roomPath } from "./_components/RoomEntry"
import Home from "./page"

it("offers room creation and joining instead of a demo table", () => {
  render(<Home />)

  expect(screen.getByRole("link", { name: "Create room" })).toHaveAttribute(
    "href",
    "/create-table",
  )
  expect(screen.queryByRole("link", { name: /demo/i })).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole("button", { name: "Join room" }))
  expect(screen.getByRole("dialog", { name: "Join a room" })).toBeVisible()
  expect(screen.getByLabelText("Room link")).toBeVisible()
})

it("accepts only room links on the current site", () => {
  const origin = "https://poker-desk-pi.vercel.app"
  expect(roomPath(`${origin}/r/abc123`, origin)).toBe("/r/abc123")
  expect(roomPath("/r/abc123", origin)).toBe("/r/abc123")
  expect(roomPath("https://example.com/r/abc123", origin)).toBeUndefined()
  expect(roomPath(`${origin}/spaces`, origin)).toBeUndefined()
})
