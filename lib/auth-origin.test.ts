import { afterEach, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/db/client", () => ({ db: {} }))
vi.mock("@/lib/db/merge-guest", () => ({ mergeGuestInto: vi.fn() }))
vi.mock("better-auth/adapters/drizzle", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory")
  return {
    drizzleAdapter: () =>
      memoryAdapter({ user: [], session: [], account: [], verification: [] }),
  }
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

it.each([
  "https://poker.notjustweb.com",
  "https://poker-desk-pi.vercel.app",
  "http://localhost:3000",
])("starts Google sign-in with a callback on %s", async (origin) => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "test-client")
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret")
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
  vi.stubEnv("BETTER_AUTH_URL", "https://poker-desk-pi.vercel.app")
  const { auth } = await import("./auth")
  const response = await auth.handler(
    new Request(`${origin}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({
        provider: "google",
        callbackURL: "/",
        disableRedirect: true,
      }),
    }),
  )

  expect(response.status).toBe(200)
  const result = await response.json()
  expect(new URL(result.url).searchParams.get("redirect_uri")).toBe(
    `${origin}/api/auth/callback/google`,
  )
  expect(response.headers.get("set-cookie")).not.toMatch(/;\s*domain=/i)
})

it("does not issue OAuth callbacks for an unapproved host", async () => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "test-client")
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret")
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
  vi.stubEnv("BETTER_AUTH_URL", "https://poker-desk-pi.vercel.app")
  const { auth } = await import("./auth")
  await expect(
    auth.handler(
      new Request("https://unrelated.example/api/auth/sign-in/social", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://unrelated.example",
        },
        body: JSON.stringify({ provider: "google", callbackURL: "/" }),
      }),
    ),
  ).rejects.toThrow("not in the allowed hosts list")
})

it("keeps concurrent requests on their own host and ignores forwarded host headers", async () => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "test-client")
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-client-secret")
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
  vi.stubEnv("BETTER_AUTH_URL", "https://poker-desk-pi.vercel.app")
  vi.stubEnv("VERCEL_URL", "poker-preview.vercel.app")
  const { auth } = await import("./auth")
  const origins = [
    "https://poker.notjustweb.com",
    "https://poker-desk-pi.vercel.app",
    "https://poker-preview.vercel.app",
  ]
  const responses = await Promise.all(
    origins.map((origin) =>
      auth.handler(
        new Request(`${origin}/api/auth/sign-in/social`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin,
            "x-forwarded-host": "unrelated.example",
          },
          body: JSON.stringify({ provider: "google", callbackURL: "/" }),
        }),
      ),
    ),
  )

  for (const [index, response] of responses.entries()) {
    expect(response.status).toBe(200)
    const result = await response.json()
    expect(new URL(result.url).searchParams.get("redirect_uri")).toBe(
      `${origins[index]}/api/auth/callback/google`,
    )
  }
})
