import "server-only"

import { z } from "zod"
import { authorizationUrl } from "./grant"

export type JiraConfig = {
  clientId: string
  clientSecret: string
  redirectUri: string
  encryptionKey: string
}

export async function exchangeCode(
  config: JiraConfig,
  code: string,
): Promise<{ accessToken: string; expiresIn: number }> {
  authorizationUrl(config, "state")
  if (!code || !config.clientSecret) throw new Error("Jira connection failed")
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
  if (!response.ok) throw new Error("Jira connection failed")
  const parsed = z
    .object({
      access_token: z.string().min(1).max(2048),
      expires_in: z.number().int().positive().max(86400),
    })
    .safeParse(await response.json())
  if (!parsed.success) throw new Error("Jira connection failed")
  return {
    accessToken: parsed.data.access_token,
    expiresIn: parsed.data.expires_in,
  }
}
