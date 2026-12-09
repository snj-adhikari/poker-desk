import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import SignUpPage from "./sign-up/page"
import { SignInMethods } from "./sign-in/SignInMethods"

vi.mock("@/lib/auth", () => ({
  configuredProviders: ["google", "github", "atlassian"],
}))
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { social: vi.fn() } },
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }))
afterEach(cleanup)

it("offers social sign-up alongside the email form", () => {
  render(<SignUpPage />)

  expect(screen.getByLabelText("Name")).toBeVisible()
  expect(screen.getByLabelText("Email")).toBeVisible()
  expect(screen.getByLabelText("Password")).toBeVisible()
  expect(screen.getByText("or")).toBeVisible()
  expect(
    screen.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible()
  expect(
    screen.getByRole("button", { name: "Continue with GitHub" }),
  ).toBeVisible()
  expect(
    screen.getByRole("button", { name: "Continue with Atlassian" }),
  ).toBeVisible()
})

it("explains an unlinked account accessibly and preserves the return destination", async () => {
  render(
    await SignInMethods({
      searchParams: Promise.resolve({
        error: "account_not_linked",
        provider: "atlassian",
        callbackURL: "/rooms",
      }),
    }),
  )
  const alert = await screen.findByRole("alert")
  expect(alert).toHaveTextContent(/sign in.*existing/i)
  expect(alert).toHaveTextContent(/connect.*atlassian/i)
})

it("shows a safe generic message for unknown callback errors", async () => {
  render(
    await SignInMethods({
      searchParams: Promise.resolve({ error: "untrusted remote details" }),
    }),
  )
  expect(await screen.findByRole("alert")).toHaveTextContent(/try again/i)
  expect(screen.queryByText("untrusted remote details")).not.toBeInTheDocument()
})

it("explains legacy homepage error redirects without a callback URL", async () => {
  render(
    await SignInMethods({
      searchParams: Promise.resolve({ error: "account_not_linked" }),
    }),
  )
  expect(screen.getByRole("alert")).toHaveTextContent(/existing account/i)
  expect(screen.getByRole("alert")).not.toHaveTextContent(/atlassian/i)
})

it.each(["google", "github", "microsoft", "unknown", "Atlassian"])(
  "uses generic account-link recovery for provider %s",
  async (provider) => {
    render(
      await SignInMethods({
        searchParams: Promise.resolve({
          error: "account_not_linked",
          provider,
        }),
      }),
    )
    expect(screen.getByRole("alert")).toHaveTextContent(/existing account/i)
    expect(screen.getByRole("alert")).not.toHaveTextContent(/atlassian/i)
  },
)

it("uses generic recovery for ambiguous provider context", async () => {
  render(
    await SignInMethods({
      searchParams: Promise.resolve({
        error: "account_not_linked",
        provider: ["atlassian", "google"],
      }),
    }),
  )
  expect(screen.getByRole("alert")).not.toHaveTextContent(/atlassian/i)
})

it.each([
  "email_does_not_match",
  "account_already_linked_to_different_user",
  "linking_unavailable",
])("uses generic wording for contextless %s errors", async (error) => {
  render(await SignInMethods({ searchParams: Promise.resolve({ error }) }))
  expect(screen.getByRole("alert")).not.toHaveTextContent(/atlassian/i)
})

it.each([
  "email_does_not_match",
  "account_already_linked_to_different_user",
  "linking_unavailable",
])(
  "uses Atlassian wording only with validated Atlassian context for %s",
  async (error) => {
    render(
      await SignInMethods({
        searchParams: Promise.resolve({ error, provider: "atlassian" }),
      }),
    )
    expect(screen.getByRole("alert")).toHaveTextContent(/atlassian/i)
  },
)

it("explains an expired social sign-in", async () => {
  render(
    await SignInMethods({
      searchParams: Promise.resolve({ error: "state_mismatch" }),
    }),
  )
  expect(screen.getByRole("alert")).toHaveTextContent(/expired.*try again/i)
})
