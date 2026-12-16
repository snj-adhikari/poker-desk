import "server-only"

import { auth } from "@/lib/auth"
import { canJoinTable, shareCookieName } from "@/lib/tables/access"
import { authorizationUrl } from "./grant"
import type { JiraConfig } from "./oauth"
import type { NextRequest } from "next/server"

export function jiraConfig(): JiraConfig {
  const config = {
    clientId: (
      process.env.ATLASSIAN_JIRA_CLIENT_ID ||
      process.env.ATLASSIAN_CLIENT_ID ||
      ""
    ).trim(),
    clientSecret: (
      process.env.ATLASSIAN_JIRA_CLIENT_SECRET ||
      process.env.ATLASSIAN_CLIENT_SECRET ||
      ""
    ).trim(),
    redirectUri: (process.env.ATLASSIAN_JIRA_REDIRECT_URI ?? "").trim(),
    encryptionKey: (process.env.JIRA_TOKEN_ENCRYPTION_KEY ?? "").trim(),
  }
  authorizationUrl(config, "state")
  const key = Buffer.from(config.encryptionKey, "base64")
  if (
    !config.clientSecret ||
    key.length !== 32 ||
    key.toString("base64") !== config.encryptionKey
  )
    throw new Error("Jira connection is not configured")
  return config
}

export async function dealerForRequest(
  request: NextRequest,
  slug: string,
  tableId: string,
) {
  const session = await auth.api.getSession({
    headers: request.headers,
    query: { disableCookieCache: true },
  })
  if (!session) return null
  const found = await canJoinTable(
    slug,
    tableId,
    session.user,
    request.cookies.get(shareCookieName(tableId))?.value,
  )
  if (
    !found ||
    found.table.dealerId !== session.user.id ||
    found.table.status !== "open"
  )
    return null
  return { session, found }
}

export const jiraCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api/jira",
}

export const jiraStateCookie = "jira_oauth_state"
