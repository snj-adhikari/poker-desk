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
