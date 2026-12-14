import "server-only"

import { z } from "zod"
import { authorizationUrl } from "./grant"

export type JiraConfig = {
  clientId: string
  clientSecret: string
  redirectUri: string
  encryptionKey: string
}

const ATLASSIAN_ERROR_CODES = new Set([
  "invalid_client",
  "invalid_grant",
  "redirect_uri_mismatch",
  "unauthorized_client",
  "unsupported_grant_type",
  "access_denied",
])

export class JiraTokenError extends Error {
  constructor(readonly detail?: string) {
    super("Jira connection failed")
  }
}

export async function exchangeCode(
  config: JiraConfig,
  code: string,
): Promise<{ accessToken: string; expiresIn: number }> {
  authorizationUrl(config, "state")
  if (!code || !config.clientSecret) throw new JiraTokenError()
  const response = await fetch("https://auth.atlassian.com/oauth/token", {
    method: "POST",
    headers: { "Content-type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: config.redirectUri,
    }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) {
    let detail: string | undefined
    try {
      const body: unknown = await response.json()
      const code = z.object({ error: z.string() }).safeParse(body)
      if (code.success && ATLASSIAN_ERROR_CODES.has(code.data.error))
        detail = code.data.error
    } catch {
      // ignore parse errors — only surfacing the allow-listed code
    }
    throw new JiraTokenError(detail)
  }
  const parsed = z
    .object({
      access_token: z.string().min(1).max(8192),
      expires_in: z.number().int().positive().max(86400),
    })
    .safeParse(await response.json())
  if (!parsed.success) throw new JiraTokenError()
  return {
    accessToken: parsed.data.access_token,
    expiresIn: parsed.data.expires_in,
  }
}
