import { expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
import { exchangeCode } from "./oauth"

it("exchanges the code using the fixed Atlassian endpoint without redirects", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValue(
      Response.json({ access_token: "a-token", expires_in: 3600 }),
    )
  vi.stubGlobal("fetch", fetcher)
  try {
    await expect(
      exchangeCode(
        {
          clientId: "client",
          clientSecret: "secret",
          redirectUri: "https://poker.example/api/jira/callback",
          encryptionKey: Buffer.alloc(32, 7).toString("base64"),
        },
        "code",
      ),
    ).resolves.toEqual({ accessToken: "a-token", expiresIn: 3600 })
    expect(fetcher.mock.calls[0][0]).toBe(
      "https://auth.atlassian.com/oauth/token",
    )
    expect(fetcher.mock.calls[0][1].redirect).toBe("error")
  } finally {
    vi.unstubAllGlobals()
  }
})
