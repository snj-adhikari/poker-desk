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
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  linkSocial.mockReset()
})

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

it("starts a queued Atlassian link once after sign-in", async () => {
  linkSocial.mockResolvedValue({})
  sessionStorage.setItem("pending-link", `atlassian:${Date.now()}`)
  render(<ConnectAtlassian />)
  await waitFor(() =>
    expect(linkSocial).toHaveBeenCalledWith({
      provider: "atlassian",
      callbackURL: "/me?linked=atlassian",
      errorCallbackURL: "/sign-in?provider=atlassian",
    }),
  )
  expect(linkSocial).toHaveBeenCalledTimes(1)
  expect(sessionStorage.getItem("pending-link")).toBeNull()
})

it("does not start linking without a queued request", () => {
  render(<ConnectAtlassian />)
  expect(linkSocial).not.toHaveBeenCalled()
})

it("drops a queued Atlassian link older than 10 minutes", () => {
  sessionStorage.setItem(
    "pending-link",
    `atlassian:${Date.now() - 11 * 60_000}`,
  )
  render(<ConnectAtlassian />)
  expect(linkSocial).not.toHaveBeenCalled()
  expect(sessionStorage.getItem("pending-link")).toBeNull()
})
