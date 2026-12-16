import { expect, it } from "vitest"

import { settleRound } from "./chips-settle"

const ledger = (...ids: string[]) =>
  ids.map((userId) => ({ userId, blind: 2, winnings: 0 }))

it("pays the closest voter the pot and records net chips for signed-in voters", () => {
  const out = settleRound({
    votes: { a: "3", b: "3", c: "8" },
    roles: {},
    ledger: ledger("a", "b", "c"),
    loggedInIds: new Set(["a", "c"]),
  })
  expect(out.result.refunded).toBe(false)
  expect(out.chipsWon.map((w) => w.userId).sort()).toEqual(["a", "b"])
  expect(out.balanceDeltas.map((d) => d.amount)).toEqual([3, 3])
  expect(out.ledger.find((r) => r.userId === "a")?.winnings).toBe(3)
  expect(out.ledger.find((r) => r.userId === "c")?.winnings).toBe(0)
  expect(out.profiles).toEqual([
    { userId: "a", net: 1, won: true },
    { userId: "c", net: -2, won: false },
  ])
})

it("refunds every blind and skips profiles when all votes tie", () => {
  const out = settleRound({
    votes: { a: "5", b: "5" },
    roles: {},
    ledger: ledger("a", "b"),
    loggedInIds: new Set(["a", "b"]),
  })
  expect(out.result.refunded).toBe(true)
  expect(out.ledger.map((r) => r.winnings)).toEqual([2, 2])
  expect(out.balanceDeltas).toEqual([
    { userId: "a", amount: 2 },
    { userId: "b", amount: 2 },
  ])
  expect(out.profiles).toEqual([])
  expect(out.chipsWon).toEqual([])
})

it("leaves non-paying voters out of the refund", () => {
  const out = settleRound({
    votes: { a: "5" },
    roles: {},
    ledger: [{ userId: "a", blind: 0, winnings: 0 }],
    loggedInIds: new Set(),
  })
  expect(out.balanceDeltas).toEqual([])
  expect(out.ledger[0].winnings).toBe(0)
})

it("refunds when there are no numeric votes", () => {
  const out = settleRound({
    votes: { a: "?" },
    roles: {},
    ledger: ledger("a"),
    loggedInIds: new Set(["a"]),
  })
  expect(out.result).toMatchObject({ pot: 0, refunded: true })
})
