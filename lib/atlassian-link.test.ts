// @vitest-environment node
import { beforeAll, beforeEach, expect, it, vi } from "vitest"
import { socialErrorCallbackURL } from "./social-error"

const store = vi.hoisted(() => ({
  user: [] as Record<string, unknown>[],
  session: [] as Record<string, unknown>[],
  account: [] as Record<string, unknown>[],
  verification: [] as Record<string, unknown>[],
}))
const database = vi.hoisted(() => ({ execute: vi.fn() }))

vi.mock("server-only", () => ({}))
vi.mock("@/lib/db/client", () => ({ db: database }))
vi.mock("@/lib/db/merge-guest", () => ({ mergeGuestInto: vi.fn() }))
vi.mock("better-auth/adapters/drizzle", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory")
  return { drizzleAdapter: () => memoryAdapter(store) }
})

const origin = "http://localhost:3000"
let handler: (request: Request) => Promise<Response>
type Provider = Awaited<
  (typeof import("./auth"))["auth"]["$context"]
>["socialProviders"][number]
let googleProvider: Provider
let providers: Provider[]

beforeAll(async () => {
  vi.stubEnv("ATLASSIAN_CLIENT_ID", "test-client")
  vi.stubEnv("ATLASSIAN_CLIENT_SECRET", "test-secret")
  vi.stubEnv("GOOGLE_CLIENT_ID", "test-google")
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "test-secret")
  vi.stubEnv("GITHUB_CLIENT_ID", "test-github")
  vi.stubEnv("GITHUB_CLIENT_SECRET", "test-secret")
  vi.stubEnv("MICROSOFT_CLIENT_ID", "test-microsoft")
  vi.stubEnv("MICROSOFT_CLIENT_SECRET", "test-secret")
  vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-with-at-least-32-characters")
  vi.stubEnv("BETTER_AUTH_URL", origin)
  const route = await import("@/app/api/auth/[...all]/route")
  handler = route.GET
  const { auth } = await import("./auth")
  providers = (await auth.$context).socialProviders
  googleProvider = providers.find((provider) => provider.id === "google")!
})

beforeEach(() => {
  Object.values(store).forEach((entries) => entries.splice(0))
  database.execute.mockResolvedValue([{ ready: true }])
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      if (url.startsWith("https://auth.atlassian.com/oauth/token")) {
        return Response.json({
          access_token: "test-access",
          token_type: "Bearer",
        })
      }
      if (url.startsWith("https://api.atlassian.com/me")) {
        return Response.json({
          account_id: "atlassian-123",
          email: "person@example.com",
          name: "Person",
        })
      }
      throw new Error(`Unexpected fetch ${url}`)
    }),
  )
})

function cookies(response: Response) {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ")
}

async function post(path: string, body: object, cookie = "") {
  return handler(
    new Request(`${origin}/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin,
        host: "localhost:3000",
        cookie,
      },
      body: JSON.stringify(body),
    }),
  )
}

async function signUp(email = "person@example.com") {
  const response = await post("/sign-up/email", {
    name: "Person",
    email,
    password: "example-password",
  })
  expect(response.status).toBe(200)
  return cookies(response)
}

async function start(path: string, cookie = "") {
  const response = await post(
    path,
    {
      provider: "atlassian",
      callbackURL: "/me",
      errorCallbackURL: socialErrorCallbackURL(
        "atlassian",
        path === "/link-social" ? undefined : "/me",
      ),
    },
    cookie,
  )
  expect(response.status).toBe(200)
  const body = await response.json()
  return {
    state: new URL(body.url).searchParams.get("state"),
    cookie: [cookie, cookies(response)].filter(Boolean).join("; "),
  }
}

async function callback(flow: { state: string | null; cookie: string }) {
  return handler(
    new Request(
      `${origin}/api/auth/callback/atlassian?state=${flow.state}&code=test`,
      { headers: { cookie: flow.cookie } },
    ),
  )
}

it("links Atlassian only after an authenticated linkSocial flow", async () => {
  const cookie = await signUp()
  const response = await callback(await start("/link-social", cookie))
  expect(response.headers.get("location")).toBe("/me")
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(1)
  expect(store.account.find((a) => a.providerId === "atlassian")?.userId).toBe(
    store.user[0].id,
  )
  const signedIn = await callback(await start("/sign-in/social"))
  expect(signedIn.headers.get("location")).toBe("/me")
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(1)
})

it("does not implicitly link an unverified Atlassian email", async () => {
  await signUp()
  store.user[0].emailVerified = true
  const response = await callback(await start("/sign-in/social"))
  expect(response.headers.get("location")).toBe(
    "/sign-in?provider=atlassian&callbackURL=%2Fme&error=account_not_linked",
  )
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(0)
})

it("allows a new Atlassian identity to create its own account", async () => {
  const response = await callback(await start("/sign-in/social"))
  expect(response.headers.get("location")).toBe("/me")
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(1)
  expect(store.user[0].emailVerified).toBe(false)
})

it("does not allow a guest to initiate account linking", async () => {
  const guest = await post("/sign-in/anonymous", {})
  const response = await post(
    "/link-social",
    { provider: "atlassian" },
    cookies(guest),
  )
  expect(response.status).toBe(403)
})

it("rejects links after the initiating session has been revoked", async () => {
  const cookie = await signUp()
  const flow = await start("/link-social", cookie)
  store.session.splice(0)
  const response = await callback(flow)
  expect(response.headers.get("location")).toContain(
    "error=unable_to_link_account",
  )
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(0)
})

it("rejects a provider identity already owned by another user", async () => {
  const cookie = await signUp()
  store.account.push({
    id: "other-account",
    providerId: "atlassian",
    accountId: "atlassian-123",
    userId: "other-user",
  })
  const response = await callback(await start("/link-social", cookie))
  expect(response.headers.get("location")).toContain(
    "error=account_already_linked_to_different_user",
  )
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(1)
})

it("rejects a link when the email addresses differ", async () => {
  const cookie = await signUp("different@example.com")
  const response = await callback(await start("/link-social", cookie))
  expect(response.headers.get("location")).toBe(
    "/sign-in?provider=atlassian&error=email_does_not_match",
  )
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(0)
})

it("rejects a callback without the initiating state cookie", async () => {
  const cookie = await signUp()
  const flow = await start("/link-social", cookie)
  const response = await callback({ ...flow, cookie: "" })
  expect(response.headers.get("location")).toContain("error=state_mismatch")
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(0)
})

it("sends a missing-state callback to the sign-in page", async () => {
  const response = await handler(
    new Request(`${origin}/api/auth/callback/google?code=test`),
  )
  expect(response.headers.get("location")).toBe(
    "/sign-in?error=state_not_found&provider=google",
  )
})

it("fails closed when the provider identity uniqueness constraint is missing", async () => {
  const cookie = await signUp()
  const flow = await start("/link-social", cookie)
  database.execute.mockResolvedValueOnce([{ ready: false }])
  const response = await callback(flow)
  expect(response.headers.get("location")).toContain(
    "error=linking_unavailable",
  )
  expect(
    store.account.filter((a) => a.providerId === "atlassian"),
  ).toHaveLength(0)
})

it.each(["google", "github", "microsoft"] as const)(
  "never implicitly links a %s sign-in to an existing account",
  async (id) => {
    await signUp()
    store.user[0].emailVerified = true
    const provider = providers.find((p) => p.id === id)!
    vi.spyOn(provider, "validateAuthorizationCode").mockResolvedValue({
      accessToken: "provider-access",
    })
    vi.spyOn(provider, "getUserInfo").mockResolvedValue({
      user: {
        name: "Person",
        email: "person@example.com",
        emailVerified: true,
      },
      data: { id: `${id}-123`, sub: `${id}-123`, oid: `${id}-123` },
    })
    const response = await post("/sign-in/social", {
      provider: id,
      callbackURL: "/rooms",
      errorCallbackURL: socialErrorCallbackURL(id, "/rooms"),
    })
    const body = await response.json()
    const state = new URL(body.url).searchParams.get("state")
    const callbackResponse = await handler(
      new Request(
        `${origin}/api/auth/callback/${id}?state=${state}&code=test`,
        {
          headers: { cookie: cookies(response) },
        },
      ),
    )
    const location = new URL(
      callbackResponse.headers.get("location") ?? "",
      origin,
    )
    expect(location.pathname).toBe("/sign-in")
    expect(location.searchParams.get("error")).toBe("account_not_linked")
    expect(location.searchParams.get("provider")).toBe(id)
    expect(store.account.some((a) => a.providerId === id)).toBe(false)
    vi.restoreAllMocks()
  },
)

it("redirects unexpected social callback failures to sign-in", async () => {
  vi.spyOn(googleProvider, "validateAuthorizationCode").mockResolvedValue({
    accessToken: "test",
  })
  vi.spyOn(googleProvider, "getUserInfo").mockRejectedValue(
    new Error("failure"),
  )
  const response = await post("/sign-in/social", {
    provider: "google",
    callbackURL: "/",
    errorCallbackURL: "/sign-in",
  })
  const state = new URL((await response.json()).url).searchParams.get("state")
  const result = await handler(
    new Request(`${origin}/api/auth/callback/google?state=${state}&code=test`, {
      headers: { cookie: cookies(response) },
    }),
  )
  expect(result.headers.get("location")).toContain("/sign-in?error=")
  vi.restoreAllMocks()
})
