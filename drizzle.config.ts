import { existsSync } from "node:fs"

import { defineConfig } from "drizzle-kit"

if (existsSync(".env.local")) process.loadEnvFile(".env.local")

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.POSTGRES_URL_NON_POOLING ?? "" },
})
