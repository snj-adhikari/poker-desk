import { expect, it, vi } from "vitest"
import { HomeRoute } from "./_components/HomeRoute"

const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`redirect:${url}`)
  }),
)
vi.mock("next/navigation", () => ({ redirect }))
vi.mock("./_components/HomeContent", () => ({ HomeContent: () => null }))

it("redirects legacy homepage OAuth errors to the sign-in page", async () => {
  await expect(
    HomeRoute({
      searchParams: Promise.resolve({ error: "account_not_linked" }),
    }),
  ).rejects.toThrow("redirect:/sign-in?error=account_not_linked")
})

it("preserves only a safe return destination on a legacy error", async () => {
  await expect(
    HomeRoute({
      searchParams: Promise.resolve({
        error: "state_mismatch",
        callbackURL: "/rooms?tab=one",
      }),
    }),
  ).rejects.toThrow(
    "redirect:/sign-in?error=state_mismatch&callbackURL=%2Frooms%3Ftab%3Done",
  )
  await expect(
    HomeRoute({
      searchParams: Promise.resolve({
        error: "state_mismatch",
        callbackURL: "//example.com",
      }),
    }),
  ).rejects.toThrow("redirect:/sign-in?error=state_mismatch")
})

it("leaves a normal homepage visit unchanged", async () => {
  await expect(
    HomeRoute({ searchParams: Promise.resolve({}) }),
  ).resolves.toBeTruthy()
})
