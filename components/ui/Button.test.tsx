import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import { Button } from "./Button"

describe("Button", () => {
  it("defaults to the primary md variant", () => {
    render(<Button>Save</Button>)
    const btn = screen.getByRole("button", { name: "Save" })
    expect(btn).toHaveClass("primary", "md")
    expect(btn).toHaveAttribute("type", "button")
  })

  it("applies the danger lg variant", () => {
    render(
      <Button variant="danger" size="lg">
        Delete
      </Button>,
    )
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass(
      "danger",
      "lg",
    )
  })

  it("renders a link when given href", () => {
    render(<Button href="/design-system">Design system</Button>)
    expect(screen.getByRole("link", { name: "Design system" })).toHaveAttribute(
      "href",
      "/design-system",
    )
  })
})
