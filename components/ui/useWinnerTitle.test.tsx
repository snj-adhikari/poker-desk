import { cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, expect, it } from "vitest"
import { useWinnerTitle, winnerTitle } from "./useWinnerTitle"

const winners = [
  { userId: "a", name: "Ari" },
  { userId: "b", name: "Bo" },
]

beforeEach(() => {
  document.title = "Poker Arena"
})
afterEach(cleanup)

it("words the title for the viewer and for others", () => {
  expect(winnerTitle(winners, "a")).toBe("You won! - Poker Arena")
  expect(winnerTitle(winners, "z")).toBe("Ari & Bo won - Poker Arena")
})

it("sets the title and restores it on unmount", () => {
  const { unmount } = renderHook(() => useWinnerTitle("Ari won - Poker Arena"))
  expect(document.title).toBe("Ari won - Poker Arena")
  unmount()
  expect(document.title).toBe("Poker Arena")
})

it("restores the original when the title clears or the round changes", () => {
  const { rerender } = renderHook(({ t }) => useWinnerTitle(t), {
    initialProps: { t: "Ari won - Poker Arena" as string | null },
  })
  rerender({ t: "Bo won - Poker Arena" })
  expect(document.title).toBe("Bo won - Poker Arena")
  rerender({ t: null })
  expect(document.title).toBe("Poker Arena")
})
