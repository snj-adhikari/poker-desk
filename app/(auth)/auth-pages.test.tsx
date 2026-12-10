import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import SignUpPage from "./sign-up/page"
import { SignInMethods } from "./sign-in/SignInMethods"

vi.mock("@/lib/auth", () => ({
  configuredProviders: ["google", "github", "atlassian"],
}))
const { social, email, replace } = vi.hoisted(() => ({
  social: vi.fn(),
  email: vi.fn(),
  replace: vi.fn(),
}))
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { social, email } },
}))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
}))
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.clearAllMocks()
})

const atlassianNotLinked = () =>
  SignInMethods({
    searchParams: Promise.resolve({
      error: "account_not_linked",
      provider: "atlassian",
      callbackURL: "/rooms",
    }),
  })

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

it("explains an Atlassian email that already has an account", async () => {
  render(await atlassianNotLinked())
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "This email is already used with a different sign-in method. Sign in once with it and we'll connect Atlassian for you.",
  )
})

it("offers only working sign-in methods and no sign-up for an unlinked Atlassian email", async () => {
  render(await atlassianNotLinked())
  expect(screen.getByLabelText("Email")).toBeVisible()
  expect(screen.getByLabelText("Password")).toBeVisible()
  expect(
    screen.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible()
  expect(
    screen.queryByRole("button", { name: "Continue with Atlassian" }),
  ).not.toBeInTheDocument()
  expect(
    screen.queryByRole("button", { name: "Continue with GitHub" }),
  ).not.toBeInTheDocument()
  expect(
    screen.getByRole("link", { name: "Forgot password?" }),
  ).toHaveAttribute("href", "/forgot-password")
  expect(
    screen.queryByRole("link", { name: /create an account/i }),
  ).not.toBeInTheDocument()
})

it("queues Atlassian linking and lands on /me after email sign-in", async () => {
  email.mockResolvedValue({})
  render(await atlassianNotLinked())
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "a@example.com" },
  })
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "password1" },
  })
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }))
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/me"))
  expect(sessionStorage.getItem("pending-link")).toMatch(/^atlassian:\d+$/)
})

it("queues Atlassian linking and lands on /me after Google sign-in", async () => {
  social.mockResolvedValue({})
  render(await atlassianNotLinked())
  fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }))
  await waitFor(() =>
    expect(social).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "google", callbackURL: "/me" }),
    ),
  )
  expect(sessionStorage.getItem("pending-link")).toMatch(/^atlassian:\d+$/)
})

it("keeps sign-up and every provider outside the unlinked Atlassian case", async () => {
  render(await SignInMethods({ searchParams: Promise.resolve({}) }))
  expect(
    screen.getByRole("link", { name: /create an account/i }),
  ).toHaveAttribute("href", "/sign-up")
  expect(
    screen.getByRole("button", { name: "Continue with Atlassian" }),
  ).toBeVisible()
  expect(sessionStorage.getItem("pending-link")).toBeNull()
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
