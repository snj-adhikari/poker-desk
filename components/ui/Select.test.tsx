import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { Select } from "./Select"

afterEach(cleanup)

describe("Select", () => {
  it("renders a labelled select with its options", () => {
    render(
      <Select label="Board" defaultValue="b">
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    )
    const select = screen.getByLabelText("Board")
    expect(select.tagName).toBe("SELECT")
    expect(screen.getAllByRole("option")).toHaveLength(2)
    expect(select).toHaveValue("b")
  })

  it("calls onChange and respects disabled", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Select label="Board" onChange={onChange}>
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    )
    fireEvent.change(screen.getByLabelText("Board"), { target: { value: "b" } })
    expect(onChange).toHaveBeenCalledTimes(1)
    rerender(
      <Select label="Board" disabled>
        <option value="a">A</option>
      </Select>,
    )
    expect(screen.getByLabelText("Board")).toBeDisabled()
  })
})
