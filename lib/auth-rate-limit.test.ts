import { expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/db/client", () => ({ db: {} }))
vi.mock("@/lib/db/merge-guest", () => ({ mergeGuestInto: vi.fn() }))

it("lets a room of guests on one network sign in together", async () => {
  vi.stubEnv("NODE_ENV", "production")
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000")
  const { auth } = await import("./auth")

  const statuses = []
  for (let guest = 0; guest < 8; guest++) {
    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/anonymous", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          "x-forwarded-for": "203.0.113.7",
        },
        body: "{}",
      }),
    )
    statuses.push(response.status)
  }

  expect((await auth.$context).rateLimit.enabled).toBe(true)
  expect(statuses).not.toContain(429)
}, 20_000)
