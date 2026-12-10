import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { authorizationUrl, openGrant, sealGrant } from "./grant"

const key = Buffer.alloc(32, 7).toString("base64")

describe("Jira browser grants", () => {
  it("requests only read access and does not ask for a refresh token", () => {
    const url = new URL(
      authorizationUrl(
        {
          clientId: "client",
          redirectUri: "https://poker.example/api/jira/callback",
        },
        "state",
      ),
    )
    expect(url.origin).toBe("https://auth.atlassian.com")
    const scopes = url.searchParams.get("scope")?.split(" ") ?? []
    expect(scopes).toContain("read:board-scope:jira-software")
    expect(scopes).toContain("read:issue-details:jira")
    expect(scopes).not.toContain("offline_access")
    expect(scopes.some((scope) => scope.startsWith("write:"))).toBe(false)
  })

  it("binds encrypted credentials to the session and table and expires them", () => {
    const grant = {
      userId: "user-1",
      sessionId: "session-1",
      slug: "room",
      tableId: "table-1",
      accessToken: "private-token",
      expiresAt: 2000,
    }
    const sealed = sealGrant(grant, key)
    expect(sealed).not.toContain(grant.accessToken)
    expect(openGrant(sealed, key, "session-1", "table-1", 1000)).toEqual(grant)
    expect(openGrant(sealed, key, "session-2", "table-1", 1000)).toBeNull()
    expect(openGrant(sealed, key, "session-1", "table-2", 1000)).toBeNull()
    expect(openGrant(sealed, key, "session-1", "table-1", 2000)).toBeNull()
    expect(
      openGrant(`${sealed}x`, key, "session-1", "table-1", 1000),
    ).toBeNull()
    expect(
      openGrant(sealed, key, "session-1", "table-1", 1000, "state"),
    ).toBeNull()
  })
})
