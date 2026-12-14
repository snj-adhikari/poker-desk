import { describe, expect, it } from "vitest"

import { botMessage, formatBotEvent } from "./format"
import { parseChatMessage } from "./message"

describe("formatBotEvent", () => {
  it.each([
    [{ type: "roundStarted" }, "New round started."],
    [
      { type: "roundStarted", ticket: "Fix login" },
      'New round started on "Fix login".',
    ],
    [
      { type: "revealed", max: "13", min: "3" },
      "Cards revealed. Max 13, min 3.",
    ],
    [{ type: "revealed" }, "Cards revealed."],
    [{ type: "votesCleared" }, "Votes cleared."],
    [{ type: "argueStarted" }, "Argue started. Outliers, make your case."],
    [
      { type: "agreed", estimate: "5", unit: "points" },
      "Round agreed at 5 points.",
    ],
    [{ type: "chipsWon", winner: "Ana", chips: 40 }, "Ana wins 40 chips."],
    [{ type: "chipsWon", winner: "Ana", chips: 1 }, "Ana wins 1 chip."],
    [
      { type: "penaltyVote", outcome: "passed", target: "Raj" },
      "Penalty vote passed for Raj.",
    ],
    [{ type: "penaltyVote", outcome: "failed" }, "Penalty vote failed."],
  ] as const)("formats %j", (event, line) => {
    expect(formatBotEvent(event)).toBe(line)
  })

  it("shortens long ticket titles", () => {
    const line = formatBotEvent({
      type: "roundStarted",
      ticket: "x".repeat(200),
    })
    expect(line.length).toBeLessThan(90)
    expect(line).toContain("…")
  })
})

describe("botMessage", () => {
  it("builds a labelled Dealer message that passes the chat schema", () => {
    const message = botMessage({ type: "votesCleared" }, 123, "id-1")
    expect(message).toEqual({
      id: "id-1",
      kind: "bot",
      name: "Dealer",
      body: "Votes cleared.",
      at: 123,
    })
    expect(parseChatMessage(message)).toEqual(message)
  })
})
