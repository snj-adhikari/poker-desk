import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

const save = vi.hoisted(() => vi.fn())
vi.mock("./actions", () => ({ saveAvatar: save }))
import { AvatarPicker } from "./AvatarPicker"

beforeEach(() => {
  save.mockReset()
})
afterEach(cleanup)

it("previews changes and saves the chosen style and rerolled seed", async () => {
  save.mockResolvedValue({})
  render(<AvatarPicker name="Ari" seed="original" style="thumbs" />)
  expect(screen.getByText("Ari")).toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "bottts" }))
  fireEvent.click(screen.getByRole("button", { name: /re-roll/i }))
  fireEvent.click(screen.getByRole("button", { name: /save avatar/i }))
  await waitFor(() => expect(save).toHaveBeenCalledOnce())
  expect(save.mock.calls[0][0].style).toBe("bottts")
  expect(save.mock.calls[0][0].seed).not.toBe("original")
  expect(await screen.findByText("Avatar saved.")).toBeInTheDocument()
})

it("shows a save failure without discarding the selection", async () => {
  save.mockResolvedValue({ error: "Avatar could not be saved. Try again." })
  render(<AvatarPicker name="Ari" seed="original" style="thumbs" />)
  fireEvent.click(screen.getByRole("button", { name: "bottts" }))
  fireEvent.click(screen.getByRole("button", { name: /save avatar/i }))
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Avatar could not be saved",
  )
  expect(screen.getByRole("button", { name: "bottts" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
})

it("credits the CC BY 4.0 avatar styles", () => {
  render(<AvatarPicker name="Ari" seed="original" style="thumbs" />)
  expect(screen.getByRole("link", { name: "Adventurer" })).toHaveAttribute(
    "href",
    "https://www.figma.com/community/file/1184595184137881796",
  )
  expect(screen.getByRole("link", { name: "Fun Emoji" })).toHaveAttribute(
    "href",
    "https://www.figma.com/community/file/968125295144990435",
  )
  expect(screen.getAllByRole("link", { name: "CC BY 4.0" })[0]).toHaveAttribute(
    "href",
    "https://creativecommons.org/licenses/by/4.0/",
  )
})
