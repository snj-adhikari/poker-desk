"use server"

import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/client"
import { tableSuit } from "@/lib/db/schema"
import { pickNewSuits } from "@/lib/player-suit"

export async function getOrAssignSuits(
  tableId: string,
  userIds: string[],
): Promise<Record<string, number>> {
  if (userIds.length === 0) return {}
  const rows = await db
    .select()
    .from(tableSuit)
    .where(eq(tableSuit.tableId, tableId))
  const existing: Record<string, number> = {}
  for (const r of rows) existing[r.userId] = r.suitIndex
  const newIds = userIds.filter((id) => !(id in existing))
  if (newIds.length > 0) {
    const picks = pickNewSuits(newIds, Object.values(existing))
    await db
      .insert(tableSuit)
      .values(
        Object.entries(picks).map(([userId, suitIndex]) => ({
          tableId,
          userId,
          suitIndex,
        })),
      )
      .onConflictDoNothing()
    Object.assign(existing, picks)
  }
  return existing
}

export async function assignSuit(
  tableId: string,
  userId: string,
): Promise<number> {
  const suits = await getOrAssignSuits(tableId, [userId])
  return suits[userId]
}
