import { render, screen, act } from "@testing-library/react"
import { useRef } from "react"
import { afterEach, expect, it, vi } from "vitest"
import { chipColourFor } from "@/lib/chip-colour"
import { RECOLOUR_MS } from "@/lib/chip-flight"
import { useChipFlights } from "./useChipFlights"

function Harness({
  votes,
  voting,
}: {
  votes: Record<string, string>
  voting: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const settled = useChipFlights({
    rootRef: ref,
    votes,
    voting,
    roundKey: "t:1",
    payout: [{ userId: "a", count: 3 }],
    colourOf: chipColourFor,
  })
  return (
    <section ref={ref}>
      <div data-chip-pot />
      <div data-seat="a" />
      <output>{settled ? "settled" : "paying"}</output>
    </section>
  )
}

function mockAnimate() {
  const animate = vi.fn(() => ({
    finished: new Promise(() => {}),
    cancel: vi.fn(),
  }))
  Object.defineProperty(HTMLElement.prototype, "animate", {
    value: animate,
    configurable: true,
    writable: true,
  })
  return animate
}

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLElement.prototype, "animate")
})

it("skips flights and settles straight away under reduced motion", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }))
  const animate = mockAnimate()
  const { rerender } = render(<Harness votes={{}} voting />)
  rerender(<Harness votes={{ a: "3" }} voting />)
  rerender(<Harness votes={{ a: "3" }} voting={false} />)
  await act(async () => {})
  expect(animate).not.toHaveBeenCalled()
  expect(screen.getByRole("status")).toHaveTextContent("settled")
})

it("flies two blind chips per new vote with transform and opacity only", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  const animate = mockAnimate()
  const { rerender, unmount, container } = render(<Harness votes={{}} voting />)
  rerender(<Harness votes={{ a: "3" }} voting />)
  expect(animate).toHaveBeenCalledTimes(2)
  const calls = animate.mock.calls as unknown as [Record<string, unknown>[]][]
  for (const [frames] of calls)
    for (const frame of frames)
      for (const key of Object.keys(frame))
        expect(["transform", "opacity", "offset"]).toContain(key)
  expect(container.querySelectorAll("section > span")).toHaveLength(2)
  unmount()
})

it("removes in-flight chips on unmount", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  mockAnimate()
  const { rerender, unmount, container } = render(<Harness votes={{}} voting />)
  rerender(<Harness votes={{ a: "3" }} voting />)
  const section = container.querySelector("section")!
  unmount()
  expect(section.querySelectorAll("span")).toHaveLength(0)
})

it("does not fly chips for votes already present on first render", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  const animate = mockAnimate()
  render(<Harness votes={{ a: "3" }} voting />)
  expect(animate).not.toHaveBeenCalled()
})

it("flies each recipient's chips in their own colour after the pot recolours", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  const animate = mockAnimate()
  const { rerender, container } = render(<Harness votes={{ a: "3" }} voting />)
  rerender(<Harness votes={{ a: "3" }} voting={false} />)
  const flyers = container.querySelectorAll<HTMLElement>("section > span")
  expect(flyers).toHaveLength(3)
  flyers.forEach((el) =>
    expect(el.style.getPropertyValue("--face")).toBe(chipColourFor("a").face),
  )
  const opts = (
    animate.mock.calls as unknown as [unknown, { delay: number }][]
  )[0][1]
  expect(opts.delay).toBeGreaterThanOrEqual(RECOLOUR_MS)
})
