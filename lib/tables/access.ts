import "server-only"

import { and, eq } from "drizzle-orm"

import { db } from "@/lib/db/client"
import { pokerTable, space } from "@/lib/db/schema"
import { hashToken } from "@/lib/invites/token"
import { getTable } from "@/lib/spaces/queries"
import { permitsShareLink } from "./share"

export const shareCookieName = (tableId: string) =>
  `table_${hashToken(tableId)}`

export async function findSharedTable(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null
  const [found] = await db
    .select({ space, table: pokerTable })
    .from(pokerTable)
    .innerJoin(space, eq(space.id, pokerTable.spaceId))
    .where(eq(pokerTable.shareTokenHash, hashToken(token)))
    .limit(1)
  return found && permitsShareLink(found.table, token) ? found : null
}

export async function canJoinTable(
  slug: string,
  tableId: string,
  viewer: { id: string; isAnonymous?: boolean | null },
  token?: string,
) {
  if (!viewer.isAnonymous) {
    const member = await getTable(slug, tableId, viewer.id)
    if (member) return { ...member, isSpaceMember: true as const }
  }
  const validToken = token && /^[A-Za-z0-9_-]{43}$/.test(token)
  if (!validToken && !viewer.isAnonymous) return null
  const [found] = await db
    .select({ space, table: pokerTable })
    .from(pokerTable)
    .innerJoin(space, eq(space.id, pokerTable.spaceId))
    .where(and(eq(space.slug, slug), eq(pokerTable.id, tableId)))
    .limit(1)
  const guestDealer =
    viewer.isAnonymous &&
    found?.table.dealerId === viewer.id &&
    found.table.status === "open"
  return found &&
    (guestDealer || (validToken && permitsShareLink(found.table, token)))
    ? { ...found, isSpaceMember: false as const }
    : null
}
