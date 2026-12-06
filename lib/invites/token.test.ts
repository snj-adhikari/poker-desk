import { describe, expect, it } from "vitest"

import { inviteSchema } from "@/lib/spaces/schemas"

import { expiresAfter, hashToken, inviteState, newInviteToken } from "./token"

describe("invite tokens", () => {
  it("are unique, url-safe and 256-bit", () => {
    const a = newInviteToken()
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(newInviteToken()).not.toBe(a)
  })

  it("hash deterministically without exposing the token", () => {
    const token = newInviteToken()
    expect(hashToken(token)).toBe(hashToken(token))
    expect(hashToken(token)).not.toContain(token)
    expect(hashToken(token)).not.toBe(hashToken(`${token}x`))
  })
})

describe("inviteState", () => {
  const now = new Date("2026-12-05T00:00:00Z")

  it("is valid until it expires", () => {
    const expiresAt = expiresAfter(7, now)
    expect(inviteState({ expiresAt, acceptedAt: null }, now)).toBe("valid")
    expect(inviteState({ expiresAt, acceptedAt: null }, expiresAt)).toBe(
      "expired",
    )
  })

  it("is single use once accepted", () => {
    expect(
      inviteState({ expiresAt: expiresAfter(7, now), acceptedAt: now }, now),
    ).toBe("accepted")
  })
})

describe("inviteSchema", () => {
  it("normalises email and bounds expiry to 1-30 days", () => {
    const ok = inviteSchema.parse({
      email: " Dev@Example.com ",
      role: "member",
      days: "7",
    })
    expect(ok).toEqual({ email: "dev@example.com", role: "member", days: 7 })
    expect(
      inviteSchema.safeParse({ email: "a@b.co", role: "member", days: "0" })
        .success,
    ).toBe(false)
    expect(
      inviteSchema.safeParse({ email: "a@b.co", role: "member", days: "31" })
        .success,
    ).toBe(false)
    expect(
      inviteSchema.safeParse({ email: "nope", role: "member", days: "7" })
        .success,
    ).toBe(false)
  })
})
