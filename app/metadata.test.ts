import { describe, expect, it, vi } from "vitest"

vi.mock("./_components/NavAccount", () => ({ NavAccount: () => null }))
vi.mock("./_components/NavSpaces", () => ({ NavSpaces: () => null }))

import { metadata } from "./layout"

describe("sharing metadata", () => {
  it("uses the public site and a poker table image for social previews", () => {
    expect(metadata.metadataBase).toEqual(
      new URL("https://poker.notjustweb.com"),
    )
    expect(metadata.openGraph).toMatchObject({
      title: "Poker Arena",
      description: expect.any(String),
      images: [{ url: "/brand/social-preview.png", width: 1200, height: 630 }],
    })
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      images: ["/brand/social-preview.png"],
    })
  })
})
