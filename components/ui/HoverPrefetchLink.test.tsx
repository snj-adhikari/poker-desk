import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

const seen = vi.hoisted(() => [] as (boolean | null | undefined)[])
vi.mock("next/link", () => ({
  default: ({
    prefetch,
    children,
    ...rest
  }: React.ComponentProps<"a"> & { prefetch?: boolean | null }) => {
    seen.push(prefetch)
    return <a {...rest}>{children}</a>
  },
}))

import { HoverPrefetchLink } from "./HoverPrefetchLink"

afterEach(() => {
  cleanup()
  seen.length = 0
})

it("does not prefetch in the viewport, so router.refresh() cannot refetch it", () => {
  render(<HoverPrefetchLink href="/me">Me</HoverPrefetchLink>)
  expect(seen.at(-1)).toBe(false)
})

it("prefetches once the user shows intent", () => {
  render(<HoverPrefetchLink href="/me">Me</HoverPrefetchLink>)
  fireEvent.mouseEnter(screen.getByRole("link", { name: "Me" }))
  expect(seen.at(-1)).toBeNull()
})

it("prefetches on keyboard focus too", () => {
  render(<HoverPrefetchLink href="/me">Me</HoverPrefetchLink>)
  fireEvent.focus(screen.getByRole("link", { name: "Me" }))
  expect(seen.at(-1)).toBeNull()
})
