import { afterEach, expect, it, vi } from "vitest"

const { normal, atlassian, execute } = vi.hoisted(() => ({
  normal: vi.fn(),
  atlassian: vi.fn(),
  execute: vi.fn(),
}))
vi.mock("@/lib/auth", () => ({
  auth: { id: "normal" },
  atlassianCallbackAuth: {},
}))
vi.mock("better-auth/next-js", () => ({
  toNextJsHandler: (instance: { id?: string }) =>
    instance.id === "normal"
      ? { GET: normal, POST: normal }
      : { GET: atlassian, POST: atlassian },
}))
vi.mock("@/lib/db/client", () => ({ db: { execute } }))

import { GET } from "./route"

afterEach(() => vi.resetAllMocks())

const callback = (provider: string) =>
  GET(new Request(`http://localhost:3000/api/auth/callback/${provider}?code=x`))

const signInParams = (response: Response) => {
  const url = new URL(response.headers.get("location") ?? "", "http://x")
  expect(url.pathname).toBe("/sign-in")
  return url.searchParams
}

it("adds the provider when a callback throws", async () => {
  normal.mockRejectedValue(new Error("boom"))
  const params = signInParams(await callback("google"))
  expect(params.get("error")).toBe("internal_server_error")
  expect(params.get("provider")).toBe("google")
})

it("adds the provider when a callback fails with a 4xx", async () => {
  normal.mockResolvedValue(new Response(null, { status: 400 }))
  const params = signInParams(await callback("github"))
  expect(params.get("error")).toBe("internal_server_error")
  expect(params.get("provider")).toBe("github")
})

it("adds the provider to Better Auth's own error redirect", async () => {
  normal.mockResolvedValue(
    Response.redirect(
      "http://localhost:3000/sign-in?error=state_mismatch",
      302,
    ),
  )
  const params = signInParams(await callback("google"))
  expect(params.get("error")).toBe("state_mismatch")
  expect(params.get("provider")).toBe("google")
})

it("keeps a successful callback redirect untouched", async () => {
  normal.mockResolvedValue(
    Response.redirect("http://localhost:3000/rooms", 302),
  )
  const response = await callback("google")
  expect(response.headers.get("location")).toBe("http://localhost:3000/rooms")
})

it("adds Atlassian context when linking is unavailable", async () => {
  execute.mockResolvedValue([{ ready: false }])
  const params = signInParams(await callback("atlassian"))
  expect(params.get("error")).toBe("linking_unavailable")
  expect(params.get("provider")).toBe("atlassian")
})

it("adds Atlassian context to its error redirect", async () => {
  execute.mockResolvedValue([{ ready: true }])
  atlassian.mockResolvedValue(
    Response.redirect(
      "http://localhost:3000/sign-in?error=account_not_linked",
      302,
    ),
  )
  const params = signInParams(await callback("atlassian"))
  expect(params.get("error")).toBe("account_not_linked")
  expect(params.get("provider")).toBe("atlassian")
})

it("ignores an unknown provider in the callback path", async () => {
  normal.mockRejectedValue(new Error("boom"))
  const params = signInParams(await callback("evil"))
  expect(params.get("provider")).toBeNull()
})
