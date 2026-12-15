import "server-only"

import { createHash } from "node:crypto"

const TTL_MS = 60_000
const MAX_ENTRIES = 500

const entries = new Map<
  string,
  { expiresAt: number; value: Promise<unknown> }
>()

export const jiraCacheScope = (
  userId: string,
  sessionId: string,
  tableId: string,
  accessToken: string,
) =>
  [
    userId,
    sessionId,
    tableId,
    createHash("sha256").update(accessToken).digest("hex").slice(0, 16),
  ].join(":")

export function cachedJira<T>(
  scope: string,
  key: string,
  load: () => Promise<T>,
  now = Date.now(),
): Promise<T> {
  const id = `${scope}|${key}`
  const hit = entries.get(id)
  if (hit && hit.expiresAt > now) return hit.value as Promise<T>
  for (const [entryId, entry] of entries)
    if (entry.expiresAt <= now) entries.delete(entryId)
  if (entries.size >= MAX_ENTRIES)
    entries.delete(entries.keys().next().value as string)
  const value = load()
  entries.set(id, { expiresAt: now + TTL_MS, value })
  value.catch(() => {
    if (entries.get(id)?.value === value) entries.delete(id)
  })
  return value
}

export const clearJiraCache = () => entries.clear()
