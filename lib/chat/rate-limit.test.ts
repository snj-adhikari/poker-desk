import { describe, expect, it } from "vitest"

import { createRateLimiter } from "./rate-limit"

describe("createRateLimiter", () => {
  it("allows one message per interval per user", () => {
    let now = 0
    const limiter = createRateLimiter(1000, () => now)
    expect(limiter.allow("u1")).toBe(true)
    expect(limiter.allow("u1")).toBe(false)
    expect(limiter.allow("u2")).toBe(true)
    now = 999
    expect(limiter.allow("u1")).toBe(false)
    now = 1000
    expect(limiter.allow("u1")).toBe(true)
  })

  it("does not extend the window when a message is refused", () => {
    let now = 0
    const limiter = createRateLimiter(1000, () => now)
    limiter.allow("u1")
    now = 900
    limiter.allow("u1")
    now = 1000
    expect(limiter.allow("u1")).toBe(true)
  })
})
