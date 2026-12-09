import { describe, expect, it } from "vitest"
import { avatarSelectionSchema } from "./avatar"
import { avatarDataUri } from "./avatar-render"

describe("avatar selection", () => {
  it("accepts supported styles and bounded seeds only", () => {
    expect(
      avatarSelectionSchema.safeParse({ seed: "my-seed", style: "thumbs" })
        .success,
    ).toBe(true)
    for (const selection of [
      { seed: "", style: "thumbs" },
      { seed: "a".repeat(129), style: "thumbs" },
      { seed: "ok", style: "unknown" },
      { seed: "ok", style: "thumbs", userId: "another-user" },
    ])
      expect(avatarSelectionSchema.safeParse(selection).success).toBe(false)
  })

  it("renders a deterministic local avatar only for valid selections", () => {
    const uri = avatarDataUri("my-seed", "thumbs")
    expect(uri).toMatch(/^data:image\/svg\+xml/)
    expect(avatarDataUri("my-seed", "thumbs")).toBe(uri)
    expect(avatarDataUri("my-seed", "unknown")).toBeUndefined()
    expect(avatarDataUri("a".repeat(129), "thumbs")).toBeUndefined()
  })
})
