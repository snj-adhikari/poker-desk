import { expect, it, vi, afterEach } from "vitest"
vi.mock("server-only", () => ({}))
vi.mock("@/lib/auth", () => ({}))
vi.mock("@/lib/tables/access", () => ({}))

afterEach(() => {
  vi.unstubAllEnvs()
})

it("accepts env values with trailing newlines and whitespace", async () => {
  const key = Buffer.alloc(32, 9).toString("base64")
  vi.stubEnv("ATLASSIAN_JIRA_CLIENT_ID", "client-id\n")
  vi.stubEnv("ATLASSIAN_JIRA_CLIENT_SECRET", "my-secret\n")
  vi.stubEnv(
    "ATLASSIAN_JIRA_REDIRECT_URI",
    "https://poker.example/api/jira/callback\n",
  )
  vi.stubEnv("JIRA_TOKEN_ENCRYPTION_KEY", `${key}\n`)
  const { jiraConfig } = await import("./request")
  const config = jiraConfig()
  expect(config.clientId).toBe("client-id")
  expect(config.clientSecret).toBe("my-secret")
  expect(config.redirectUri).toBe("https://poker.example/api/jira/callback")
  expect(config.encryptionKey).toBe(key)
})
