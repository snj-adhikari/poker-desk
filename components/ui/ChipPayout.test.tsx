import { act, render } from "@testing-library/react"
import { useRef } from "react"
import { afterEach, expect, it, vi } from "vitest"
import { assignChipColours } from "@/lib/chip-colour"
import { potOwners, payoutPlan } from "@/lib/chip-flight"
import { computeChipResult } from "@/lib/chips"
import { useChipFlights } from "./useChipFlights"

const votes = { ana: "1", ben: "5", cy: "5", di: "5", eli: "13" }
const everyone = Object.keys(votes)
const colours = assignChipColours(everyone, {
  ana: 0,
  ben: 3,
  cy: 6,
  di: 9,
  eli: 11,
})
const plan = payoutPlan(computeChipResult(votes, {}), votes)

function Table({ voting }: { voting: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useChipFlights({
    rootRef: ref,
    votes,
    voting,
    roundKey: "t:1",
    payout: plan,
    colourOf: (id) => colours.get(id)!,
  })
  return (
    <section ref={ref}>
      <div data-chip-pot />
      {everyone.map((id) => (
        <div key={id} data-seat={id} />
      ))}
    </section>
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLElement.prototype, "animate")
})

it("plans a three-way split as equal shares for the three closest voters", () => {
  expect(plan).toEqual([
    { userId: "ben", count: 4 },
    { userId: "cy", count: 4 },
    { userId: "di", count: 4 },
  ])
})

it("flies each of the three winners their own count in their own colour", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }))
  const animate = vi.fn(() => ({
    finished: new Promise(() => {}),
    cancel: vi.fn(),
  }))
  Object.defineProperty(HTMLElement.prototype, "animate", {
    value: animate,
    configurable: true,
    writable: true,
  })
  const { rerender, container } = render(<Table voting />)
  rerender(<Table voting={false} />)
  await act(async () => {})
  const flyers = [
    ...container.querySelectorAll<HTMLElement>("section > span"),
  ].map((el) => el.style.getPropertyValue("--face"))
  expect(flyers).toHaveLength(12)
  for (const id of ["ben", "cy", "di"])
    expect(
      flyers.filter((face) => face === colours.get(id)!.face),
    ).toHaveLength(4)
  for (const id of ["ana", "eli"])
    expect(flyers).not.toContain(colours.get(id)!.face)
  expect(new Set(flyers).size).toBe(3)
})

it("recolours the five-chip pot across the winners without losing a chip", () => {
  const owners = potOwners(votes, plan, false)
  expect(owners).toHaveLength(5)
  const counts = Object.fromEntries(
    ["ben", "cy", "di"].map((id) => [
      id,
      owners.filter((o) => o === id).length,
    ]),
  )
  expect(Object.values(counts).sort()).toEqual([1, 2, 2])
})
