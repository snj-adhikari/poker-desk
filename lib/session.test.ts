import { beforeEach, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`redirect:${url}`)
  }),
}))
vi.mock("react", () => ({ cache: <T>(fn: T) => fn }))
vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }))
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: mocks.getSession } },
}))

import { getFreshSession, getSession, requireFreshTableUser } from "./session"

beforeEach(() => {
  mocks.getSession.mockReset().mockResolvedValue({ user: { id: "u" } })
})

it("reads the cookie cache by default", async () => {
  await getSession()
  expect(mocks.getSession.mock.calls[0][0].query).toBeUndefined()
})

it("bypasses the cookie cache for the fresh session", async () => {
  await getFreshSession()
  expect(mocks.getSession.mock.calls[0][0].query).toEqual({
    disableCookieCache: true,
  })
})

it("sends a revoked session to sign-in on the fresh check", async () => {
  mocks.getSession.mockResolvedValue(null)
  await expect(requireFreshTableUser("/s/a/t/b")).rejects.toThrow(
    "redirect:/sign-in?callbackURL=%2Fs%2Fa%2Ft%2Fb",
  )
  expect(mocks.getSession.mock.calls[0][0].query).toEqual({
    disableCookieCache: true,
  })
})
