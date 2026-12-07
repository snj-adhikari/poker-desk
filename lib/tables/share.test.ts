import { describe, expect, it } from "vitest"

import { hashToken } from "@/lib/invites/token"
import { guestNameSchema, permitsShareLink } from "./share"

describe("table share access", () => {
  const table = {
    visibility: "public" as const,
    status: "open" as const,
    shareTokenHash: hashToken("a-valid-token"),
  }

  it("only accepts the current token on an open public table", () => {
    expect(permitsShareLink(table, "a-valid-token")).toBe(true)
    expect(permitsShareLink(table, "another-token")).toBe(false)
    expect(permitsShareLink(table, undefined)).toBe(false)
    expect(
      permitsShareLink({ ...table, shareTokenHash: null }, "a-valid-token"),
    ).toBe(false)
    expect(
      permitsShareLink({ ...table, visibility: "invite" }, "a-valid-token"),
    ).toBe(false)
    expect(
      permitsShareLink({ ...table, status: "closed" }, "a-valid-token"),
    ).toBe(false)
  })

  it("requires a trimmed display name of 2 to 24 characters", () => {
    expect(guestNameSchema.parse("  Alex  ")).toBe("Alex")
    expect(guestNameSchema.safeParse("a").success).toBe(false)
    expect(guestNameSchema.safeParse("a".repeat(24)).success).toBe(true)
    expect(guestNameSchema.safeParse("a".repeat(25)).success).toBe(false)
    expect(guestNameSchema.safeParse("   ").success).toBe(false)
  })
})
