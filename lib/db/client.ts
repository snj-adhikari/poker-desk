import "server-only"

import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"

import * as schema from "./schema"

const globalForDb = globalThis as unknown as { pgClient?: postgres.Sql }

// postgres.js connects on first query, so importing this needs no env at build time.
const client =
  globalForDb.pgClient ??
  postgres(process.env.POSTGRES_URL ?? "", { prepare: false })
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client

export const db = drizzle(client, { schema })
