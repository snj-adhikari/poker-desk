import { describe, expect, it } from "vitest"

import {
  cleanBody,
  MAX_LENGTH,
  mergeMessages,
  parseChatMessage,
  type ChatMessage,
} from "./message"

const message = (id: string, at: number): ChatMessage => ({
  id,
  kind: "user",
  userId: "u1",
  name: "Ana",
  body: "hi",
  at,
})

describe("cleanBody", () => {
  it("trims, strips control characters and rejects non-strings", () => {
    expect(cleanBody("  hello\u0000 world\n ")).toBe("hello world")
    expect(cleanBody("   ")).toBe("")
    expect(cleanBody(42)).toBe("")
    expect(cleanBody(undefined)).toBe("")
  })

  it("limits to 500 characters without splitting emoji", () => {
    expect(cleanBody("a".repeat(900))).toHaveLength(MAX_LENGTH)
    const long = cleanBody("😀".repeat(600))
    expect([...long]).toHaveLength(MAX_LENGTH)
    expect(long.endsWith("😀")).toBe(true)
  })

  it("leaves markup as plain text for the renderer to escape", () => {
    expect(cleanBody("<b>hi</b>")).toBe("<b>hi</b>")
  })
})

describe("parseChatMessage", () => {
  it("accepts a user message and a bot message", () => {
    expect(parseChatMessage(message("a", 1))).toEqual(message("a", 1))
    expect(
      parseChatMessage({
        id: "b",
        kind: "bot",
        name: "Dealer",
        body: "x",
        at: 2,
      }),
    ).not.toBeNull()
  })

  it("rejects malformed, oversized and sender-less user payloads", () => {
    expect(parseChatMessage(null)).toBeNull()
    expect(parseChatMessage({ ...message("a", 1), body: "" })).toBeNull()
    expect(
      parseChatMessage({ ...message("a", 1), body: "x".repeat(501) }),
    ).toBeNull()
    expect(
      parseChatMessage({ ...message("a", 1), userId: undefined }),
    ).toBeNull()
    expect(parseChatMessage({ ...message("a", 1), kind: "admin" })).toBeNull()
  })
})

describe("mergeMessages", () => {
  it("dedupes by id and keeps time order", () => {
    const merged = mergeMessages(
      [message("b", 20)],
      [message("a", 10), message("b", 20), message("c", 30)],
    )
    expect(merged.map((m) => m.id)).toEqual(["a", "b", "c"])
  })

  it("returns the same array when nothing is new", () => {
    const current = [message("a", 1)]
    expect(mergeMessages(current, [message("a", 1)])).toBe(current)
  })
})
