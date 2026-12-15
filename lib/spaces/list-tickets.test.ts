import { PgDialect } from "drizzle-orm/pg-core"
import { expect, it, vi } from "vitest"
vi.mock("server-only", () => ({}))
const mocks = vi.hoisted(() => ({
  where: vi.fn(),
  rows: [{ id: "a", order: 1 }],
}))
vi.mock("@/lib/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: (clause: unknown) => {
          mocks.where(clause)
          return { orderBy: () => Promise.resolve(mocks.rows) }
        },
      }),
    }),
  },
}))
import { listTickets } from "./queries"

it("loads a room's tickets from the ticket table by table id alone", async () => {
  expect(await listTickets("table-1")).toEqual(mocks.rows)
  const { sql: text, params } = new PgDialect().sqlToQuery(
    mocks.where.mock.calls[0][0],
  )
  expect(text).toBe('"ticket"."table_id" = $1')
  expect(params).toEqual(["table-1"])
})
