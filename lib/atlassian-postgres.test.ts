// @vitest-environment node
import { expect, it, vi } from "vitest"
import postgres from "postgres"
import { inspect } from "node:util"

vi.mock("server-only", () => ({}))
vi.mock("@/lib/db/merge-guest", () => ({ mergeGuestInto: vi.fn() }))

const databaseURL = process.env.AUTH_E2E_DATABASE_URL

it.skipIf(!databaseURL)(
  "prevents concurrent ownership of one Atlassian identity in Postgres",
  async () => {
    const parsed = new URL(databaseURL!)
    if (
      parsed.hostname !== "127.0.0.1" ||
      parsed.pathname !== "/poker_auth_test"
    ) {
      throw new Error(
        "AUTH_E2E_DATABASE_URL must point to the dedicated local poker_auth_test database",
      )
    }
    vi.stubEnv("POSTGRES_URL", databaseURL!)
    vi.stubEnv("ATLASSIAN_CLIENT_ID", "test-client")
    vi.stubEnv("ATLASSIAN_CLIENT_SECRET", "test-secret")
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
    vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000")
    const suffix = crypto.randomUUID()
    const identity = `racing-${suffix}`
    const names = [`first-${suffix}`, `second-${suffix}`]

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request, options?: RequestInit) => {
        const url = String(input)
        if (url.startsWith("https://auth.atlassian.com/oauth/token")) {
          const code = new URLSearchParams(String(options?.body)).get("code")
          return Response.json({
            access_token: `sensitive-token-${code}`,
            token_type: "Bearer",
          })
        }
        if (url.startsWith("https://api.atlassian.com/me")) {
          const token = new Headers(options?.headers)
            .get("authorization")
            ?.replace("Bearer sensitive-token-", "")
          return Response.json({
            account_id: identity,
            email: `${token}@example.com`,
            name: "Person",
          })
        }
        throw new Error(`Unexpected fetch ${url}`)
      }),
    )

    const origin = "http://localhost:3000"
    const { GET: handler } = await import("@/app/api/auth/[...all]/route")
    const cookie = (response: Response) =>
      response.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ")
    const post = (path: string, body: object, session = "") =>
      handler(
        new Request(`${origin}/api/auth${path}`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin,
            host: "localhost:3000",
            cookie: session,
          },
          body: JSON.stringify(body),
        }),
      )
    async function begin(name: string) {
      const signup = await post("/sign-up/email", {
        name,
        email: `${name}@example.com`,
        password: "example-password",
      })
      expect(signup.status).toBe(200)
      const session = cookie(signup)
      const link = await post(
        "/link-social",
        {
          provider: "atlassian",
          callbackURL: "/me",
          errorCallbackURL: "/sign-in",
        },
        session,
      )
      expect(link.status).toBe(200)
      const state = new URL((await link.json()).url).searchParams.get("state")
      return handler(
        new Request(
          `${origin}/api/auth/callback/atlassian?state=${state}&code=${name}`,
          {
            headers: { cookie: `${session}; ${cookie(link)}` },
          },
        ),
      )
    }
    const client = postgres(databaseURL!, { prepare: false })
    const errors = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const responses = await Promise.all(names.map(begin))
      const rows =
        await client`SELECT user_id FROM account WHERE provider_id = 'atlassian' AND account_id = ${identity}`
      expect(rows).toHaveLength(1)
      expect(
        responses.filter(
          (response) => response.headers.get("location") === "/me",
        ),
      ).toHaveLength(1)
      expect(
        responses.filter((response) =>
          response.headers.get("location")?.includes("/sign-in?error="),
        ),
      ).toHaveLength(1)
      expect(inspect(errors.mock.calls, { depth: 10 })).not.toContain(
        "sensitive-token-",
      )
    } finally {
      await client`DELETE FROM "user" WHERE email IN (${`${names[0]}@example.com`}, ${`${names[1]}@example.com`})`
      await client.end()
      errors.mockRestore()
      vi.unstubAllGlobals()
      vi.unstubAllEnvs()
    }
  },
)
