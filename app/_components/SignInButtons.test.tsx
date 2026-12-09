import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { SignInButtons } from "./SignInButtons"

const signIn = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { social: signIn } },
}))
afterEach(cleanup)

it("offers accessible icon buttons for the configured providers", () => {
  render(
    <SignInButtons
      providers={["google", "github", "atlassian"]}
      callbackURL="/rooms"
      appearance="icons"
    />,
  )

  for (const provider of ["Google", "GitHub", "Atlassian"]) {
    const button = screen.getByRole("button", {
      name: `Continue with ${provider}`,
    })
    expect(button.querySelector("img")).toHaveAttribute("alt", "")
  }
  fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }))
  expect(signIn).toHaveBeenCalledWith({
    provider: "google",
    callbackURL: "/rooms",
    errorCallbackURL: "/sign-in?callbackURL=%2Frooms",
  })
})

it("sends failed social sign-ins to the sign-in page", () => {
  render(<SignInButtons providers={["atlassian"]} />)
  fireEvent.click(
    screen.getByRole("button", { name: "Continue with Atlassian" }),
  )
  expect(signIn).toHaveBeenCalledWith({
    provider: "atlassian",
    callbackURL: "/",
    errorCallbackURL: "/sign-in",
  })
})
