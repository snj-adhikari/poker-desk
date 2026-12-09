import { render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import SignUpPage from "./sign-up/page"

vi.mock("@/lib/auth", () => ({
  configuredProviders: ["google", "github", "atlassian"],
}))
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { social: vi.fn() } },
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }))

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
