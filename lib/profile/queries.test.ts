import { PgDialect } from "drizzle-orm/pg-core"
import { beforeEach, describe, expect, it, vi } from "vitest"

const wheres = vi.hoisted(() => [] as unknown[])

vi.mock("server-only", () => ({}))
vi.mock("@/lib/db/client", () => {
  const chain: unknown = new Proxy(() => undefined, {
    get(_t, prop) {
      if (prop === "then")
        return (resolve: (v: unknown[]) => void) => resolve([])
      if (prop === "where") return (arg: unknown) => (wheres.push(arg), chain)
      return () => chain
    },
  })
  return { db: { select: () => chain } }
})

import {
  getBonusTotals,
  getChipProfile,
  getEstimateDistribution,
  getEstimateStats,
  getLedgerRows,
  getRoomBalances,
} from "./queries"

const dialect = new PgDialect()
const scopedTo = (where: unknown) =>
  dialect.sqlToQuery(where as Parameters<PgDialect["sqlToQuery"]>[0]).params

beforeEach(() => {
  wheres.length = 0
})

describe("profile queries", () => {
  it.each([
    ["getChipProfile", getChipProfile],
    ["getRoomBalances", getRoomBalances],
    ["getLedgerRows", getLedgerRows],
    ["getBonusTotals", getBonusTotals],
    ["getEstimateStats", getEstimateStats],
    ["getEstimateDistribution", getEstimateDistribution],
  ])("%s filters strictly by the given user id", async (_name, query) => {
    await query("user-1")
    expect(wheres).toHaveLength(1)
    expect(scopedTo(wheres[0])).toContain("user-1")
  })

  it("never binds another user's id", async () => {
    await getLedgerRows("user-1")
    expect(scopedTo(wheres[0])).not.toContain("user-2")
  })
})
