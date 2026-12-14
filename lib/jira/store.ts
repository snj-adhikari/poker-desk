import "server-only"

import { and, eq, lt } from "drizzle-orm"
import { db } from "@/lib/db/client"
import { jiraGrant } from "@/lib/db/schema"
import { openGrant, sealGrant, type JiraGrant } from "./grant"

export async function saveGrant(grant: JiraGrant, key: string): Promise<void> {
  const binding = `${grant.sessionId}:${grant.tableId}`
  const sealed = sealGrant(grant, key, "grant", binding)
  await db
    .insert(jiraGrant)
    .values({
      sessionId: grant.sessionId,
      tableId: grant.tableId,
      sealed,
      expiresAt: new Date(grant.expiresAt),
    })
    .onConflictDoUpdate({
      target: [jiraGrant.sessionId, jiraGrant.tableId],
      set: { sealed, expiresAt: new Date(grant.expiresAt) },
    })
}

export async function loadGrant(
  sessionId: string,
  tableId: string,
  key: string,
  now: number,
): Promise<JiraGrant | null> {
  const [row] = await db
    .select()
    .from(jiraGrant)
    .where(
      and(eq(jiraGrant.sessionId, sessionId), eq(jiraGrant.tableId, tableId)),
    )
  if (!row) return null
  if (row.expiresAt.getTime() <= now) {
    await db.delete(jiraGrant).where(lt(jiraGrant.expiresAt, new Date(now)))
    return null
  }
  const binding = `${sessionId}:${tableId}`
  return openGrant(row.sealed, key, sessionId, tableId, now, "grant", binding)
}
