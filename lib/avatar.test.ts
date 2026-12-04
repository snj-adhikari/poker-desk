import { describe, expect, it } from "vitest"

import { AVATAR_STYLES, withAvatarDefaults } from "./avatar"

describe("withAvatarDefaults", () => {
  it("sets a seed and a style from the allowed list when missing", () => {
    for (let i = 0; i < 50; i++) {
      const user = withAvatarDefaults({ name: "Guest" })
      expect(user.avatarSeed).toMatch(/^[0-9a-f-]{36}$/)
      expect(AVATAR_STYLES).toContain(user.avatarStyle)
      expect(user.name).toBe("Guest")
    }
  })

  it("leaves an existing seed and style untouched", () => {
    const input = { avatarSeed: "keep-me", avatarStyle: "thumbs" }
    expect(withAvatarDefaults(input)).toBe(input)
  })
})
