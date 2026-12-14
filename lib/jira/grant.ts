import "server-only"

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"
import { z } from "zod"

const grantSchema = z.object({
  userId: z.string().min(1),
  sessionId: z.string().min(1),
  slug: z.string().min(1),
  tableId: z.string().min(1),
  accessToken: z.string().min(1),
  expiresAt: z.number().int().positive(),
})

export type JiraGrant = z.infer<typeof grantSchema>

const scopes = [
  "read:board-scope:jira-software",
  "read:project:jira",
  "read:sprint:jira-software",
  "read:issue-details:jira",
  "read:jql:jira",
]

export function authorizationUrl(
  config: { clientId: string; redirectUri: string },
  state: string,
): string {
  const callback = new URL(config.redirectUri)
  if (
    !config.clientId ||
    !state ||
    (callback.protocol !== "https:" &&
      !(callback.protocol === "http:" && callback.hostname === "localhost")) ||
    callback.username ||
    callback.password ||
    callback.search ||
    callback.hash ||
    callback.pathname !== "/api/jira/callback"
  )
    throw new Error("Invalid Jira OAuth configuration")
  const url = new URL("https://auth.atlassian.com/authorize")
  url.search = new URLSearchParams({
    audience: "api.atlassian.com",
    client_id: config.clientId,
    scope: scopes.join(" "),
    redirect_uri: callback.toString(),
    state,
    response_type: "code",
    prompt: "consent",
  }).toString()
  return url.toString()
}

function parseKey(key: string) {
  const bytes = Buffer.from(key, "base64")
  if (bytes.length !== 32 || bytes.toString("base64") !== key)
    throw new Error("Invalid Jira encryption key")
  return bytes
}

export function sealGrant(
  grant: JiraGrant,
  key: string,
  purpose: "grant" | "state" = "grant",
  binding?: string,
): string {
  const value = grantSchema.parse(grant)
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", parseKey(key), iv)
  const aad = binding ? `jira:${purpose}:${binding}` : `jira:${purpose}`
  cipher.setAAD(Buffer.from(aad))
  const data = Buffer.concat([
    cipher.update(JSON.stringify(value)),
    cipher.final(),
  ])
  return [iv, cipher.getAuthTag(), data]
    .map((v) => v.toString("base64url"))
    .join(".")
}

export function openGrant(
  sealed: string,
  key: string,
  sessionId: string,
  tableId: string,
  now: number,
  purpose: "grant" | "state" = "grant",
  binding?: string,
): JiraGrant | null {
  const parts = sealed.split(".")
  if (
    parts.length !== 3 ||
    parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))
  )
    return null
  const buffers = parts.map((part) => Buffer.from(part, "base64url"))
  if (
    buffers[0].length !== 12 ||
    buffers[1].length !== 16 ||
    buffers.some((part, i) => part.toString("base64url") !== parts[i])
  )
    return null
  const keyBytes = parseKey(key)
  let text: string
  try {
    const decipher = createDecipheriv("aes-256-gcm", keyBytes, buffers[0])
    const aad = binding ? `jira:${purpose}:${binding}` : `jira:${purpose}`
    decipher.setAAD(Buffer.from(aad))
    decipher.setAuthTag(buffers[1])
    text = Buffer.concat([
      decipher.update(buffers[2]),
      decipher.final(),
    ]).toString()
  } catch {
    return null
  }
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return null
  }
  const result = grantSchema.safeParse(json)
  if (
    !result.success ||
    result.data.sessionId !== sessionId ||
    result.data.tableId !== tableId ||
    result.data.expiresAt <= now
  )
    return null
  return result.data
}
