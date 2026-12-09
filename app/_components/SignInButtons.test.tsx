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
    errorCallbackURL: "/sign-in?provider=google&callbackURL=%2Frooms",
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
    errorCallbackURL: "/sign-in?provider=atlassian",
  })
})

it("keeps safe callback destinations and discards external ones", () => {
  const { unmount } = render(
    <SignInButtons providers={["github"]} callbackURL="/r/abc?x=1#vote" />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Continue with GitHub" }))
  expect(signIn).toHaveBeenLastCalledWith({
    provider: "github",
    callbackURL: "/r/abc?x=1#vote",
    errorCallbackURL:
      "/sign-in?provider=github&callbackURL=%2Fr%2Fabc%3Fx%3D1%23vote",
  })
  unmount()
  render(<SignInButtons providers={["github"]} callbackURL="//evil.example" />)
  fireEvent.click(screen.getByRole("button", { name: "Continue with GitHub" }))
  expect(signIn).toHaveBeenLastCalledWith({
    provider: "github",
    callbackURL: "/",
    errorCallbackURL: "/sign-in?provider=github",
  })
})
