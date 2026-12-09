import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { Avatar } from "./Avatar"
import { Seat } from "./Seat"

afterEach(cleanup)

it("renders a supported stored style as a local image", () => {
  const { container } = render(
    <Seat name="Ari" seed="seed" avatarStyle="thumbs" />,
  )
  expect(container.querySelector("img")?.getAttribute("src")).toMatch(
    /^data:image\/svg\+xml/,
  )
  expect(screen.getByText("Ari")).toBeInTheDocument()
})

it("falls back to initials for absent or invalid styles", () => {
  const { container } = render(<Avatar seed="Ari" style="untrusted" />)
  expect(container.querySelector("img")).toBeNull()
  expect(container.querySelector("svg text")).toHaveTextContent("A")
})
