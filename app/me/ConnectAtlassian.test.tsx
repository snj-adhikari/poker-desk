import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { ConnectAtlassian } from "./ConnectAtlassian"

const linkSocial = vi.hoisted(() => vi.fn())
vi.mock("@/lib/auth-client", () => ({
  authClient: { linkSocial },
}))
afterEach(cleanup)

it("starts an explicit Atlassian account link", async () => {
  linkSocial.mockResolvedValue({})
  render(<ConnectAtlassian />)
  fireEvent.click(screen.getByRole("button", { name: /connect atlassian/i }))
  await waitFor(() =>
    expect(linkSocial).toHaveBeenCalledWith({
      provider: "atlassian",
      callbackURL: "/me?linked=atlassian",
      errorCallbackURL: "/sign-in?provider=atlassian",
    }),
  )
})

it("shows an accessible error if linking cannot start", async () => {
  linkSocial.mockResolvedValue({ error: { message: "Failed" } })
  render(<ConnectAtlassian />)
  fireEvent.click(screen.getByRole("button", { name: /connect atlassian/i }))
  expect(await screen.findByRole("alert")).toHaveTextContent(/try again/i)
})
