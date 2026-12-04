import { describe, expect, it } from "vitest"
import { safeCallbackURL } from "./safe-callback"

describe("safeCallbackURL", () => {
  it("accepts same-origin paths", () => {
    expect(safeCallbackURL("/spaces")).toBe("/spaces")
    expect(safeCallbackURL("/spaces/abc?tab=1#top")).toBe(
      "/spaces/abc?tab=1#top",
    )
  })

  it.each([
    "https://evil.com/spaces",
    "http://localhost:3200/spaces",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "javascript:alert(1)",
    "spaces",
    "",
    null,
    undefined,
  ])("rejects %j", (value) => {
    expect(safeCallbackURL(value)).toBe("/")
  })
})
