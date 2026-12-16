import { afterEach, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/db/client", () => ({ db: {} }))
vi.mock("@/lib/db/merge-guest", () => ({ mergeGuestInto: vi.fn() }))

afterEach(() => vi.unstubAllEnvs())

it("requests the Atlassian identity scope needed to sign in", async () => {
  vi.stubEnv("ATLASSIAN_CLIENT_ID", "test-client")
  vi.stubEnv("ATLASSIAN_CLIENT_SECRET", "test-secret")
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000")

  const { auth } = await import("./auth")
  const provider = (await auth.$context).socialProviders.find(
    ({ id }) => id === "atlassian",
  )
  if (!provider) throw new Error("Atlassian provider was not configured")
  const url = await provider.createAuthorizationURL({
    state: "test-state",
    codeVerifier: "test-code-verifier",
    redirectURI: "http://localhost:3000/api/auth/callback/atlassian",
  })

  expect(url.searchParams.get("scope")?.split(" ")).toContain("read:me")
})

it.each(["production", "preview", undefined])(
  "logs only that a password reset was requested (%s)",
  async (env) => {
    vi.resetModules()
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
    if (env) vi.stubEnv("VERCEL_ENV", env)
    const info = vi.spyOn(console, "info").mockImplementation(() => {})
    const { auth } = await import("./auth")
    const { options } = await auth.$context
    const send = options.emailAndPassword?.sendResetPassword as
      ((data: unknown) => Promise<void>) | undefined
    await send?.({
      user: { email: "person@example.com" },
      url: "https://example.com/reset/secret-token",
      token: "secret-token",
    })
    expect(info).toHaveBeenCalledExactlyOnceWith("Password reset requested")
    info.mockRestore()
  },
)

it("caches the session in a signed cookie for 60 seconds", async () => {
  vi.resetModules()
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
  const { auth } = await import("./auth")
  const { options } = await auth.$context
  expect(options.session?.cookieCache).toEqual({ enabled: true, maxAge: 60 })
})
