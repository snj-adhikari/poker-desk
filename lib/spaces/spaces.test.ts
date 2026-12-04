import { describe, expect, it } from "vitest"

import { roleSchema, spaceSchema, tableSchema } from "./schemas"
import { slugify, uniqueSlug } from "./slug"

describe("slugify", () => {
  it("lowercases, strips accents and collapses separators", () => {
    expect(slugify("  Café Squad -- Sprint #42! ")).toBe("cafe-squad-sprint-42")
  })

  it("falls back when nothing usable remains", () => {
    expect(slugify("!!!")).toBe("space")
  })

  it("caps length without a trailing dash", () => {
    const slug = slugify(`${"a".repeat(39)} b`)
    expect(slug.length).toBeLessThanOrEqual(40)
    expect(slug.endsWith("-")).toBe(false)
  })
})

describe("uniqueSlug", () => {
  it("keeps a free slug", () => {
    expect(uniqueSlug("harbour", ["other"])).toBe("harbour")
  })

  it("adds the next free numeric suffix on clash", () => {
    expect(uniqueSlug("harbour", ["harbour", "harbour-2", "harbour-4"])).toBe(
      "harbour-3",
    )
  })
})

describe("schemas", () => {
  it("trims and bounds space names to 2-40", () => {
    expect(spaceSchema.parse({ name: "  Ab  " }).name).toBe("Ab")
    expect(spaceSchema.safeParse({ name: " a " }).success).toBe(false)
    expect(spaceSchema.safeParse({ name: "a".repeat(41) }).success).toBe(false)
    expect(spaceSchema.safeParse({ name: null }).success).toBe(false)
  })

  it("bounds table names to 2-60", () => {
    expect(tableSchema.safeParse({ name: "a".repeat(60) }).success).toBe(true)
    expect(tableSchema.safeParse({ name: "a".repeat(61) }).success).toBe(false)
  })

  it("accepts only known roles", () => {
    expect(roleSchema.safeParse("admin").success).toBe(true)
    expect(roleSchema.safeParse("owner").success).toBe(false)
  })
})
