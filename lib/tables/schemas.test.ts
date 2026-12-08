import { describe, expect, it } from "vitest"
import { ticketSchema } from "./schemas"

describe("manual ticket details", () => {
  it("trims and retains details for a manual ticket", () => {
    expect(
      ticketSchema.parse({
        title: "Planning topic",
        description: "  Context\nNext step  ",
      }),
    ).toMatchObject({ description: "Context\nNext step" })
  })

  it("allows blank details and rejects overly long details", () => {
    expect(
      ticketSchema.parse({ title: "Topic", description: "  " }).description,
    ).toBeUndefined()
    expect(
      ticketSchema.safeParse({ title: "Topic", description: "x".repeat(5001) })
        .success,
    ).toBe(false)
  })
})
