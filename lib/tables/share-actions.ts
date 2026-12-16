"use server"

import { and, eq } from "drizzle-orm"
import type { Route } from "next"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { db } from "@/lib/db/client"
import { pokerTable, user } from "@/lib/db/schema"
import { needsDisplayName } from "@/lib/profile/name"
import { hashToken, newInviteToken } from "@/lib/invites/token"
import { getSession, requireTableUser } from "@/lib/session"
import { canJoinTable, findSharedTable, shareCookieName } from "./access"
import { guestNameSchema } from "./share"

export async function createShareLink(slug: string, tableId: string) {
  const viewer = await requireTableUser(`/s/${slug}/t/${tableId}`)
  const tokenCookie = (await cookies()).get(shareCookieName(tableId))?.value
  const found = await canJoinTable(slug, tableId, viewer, tokenCookie)
  if (!found || found.table.dealerId !== viewer.id)
    return { error: "Only the dealer can create a share link" }
  if (found.table.status !== "open") return { error: "This table is closed" }
  const token = newInviteToken()
  const changed = await db
    .update(pokerTable)
    .set({ visibility: "public", shareTokenHash: hashToken(token) })
    .where(
      and(
        eq(pokerTable.id, tableId),
        eq(pokerTable.dealerId, viewer.id),
        eq(pokerTable.status, "open"),
      ),
    )
    .returning({ id: pokerTable.id })
  if (!changed.length) return { error: "This table is no longer available" }
  return { token }
}

export async function joinSharedTable(token: string, name: string) {
  const session = await getSession()
  if (!session) return { error: "Your session has ended. Try again." }
  const found = await findSharedTable(token)
  if (!found) return { error: "This link is no longer available" }
  if (needsDisplayName(session.user)) {
    const parsed = guestNameSchema.safeParse(name)
    if (!parsed.success)
      return { error: "Enter a name between 2 and 24 characters" }
    await db
      .update(user)
      .set({ name: parsed.data })
      .where(and(eq(user.id, session.user.id), eq(user.isAnonymous, true)))
  }
  ;(await cookies()).set(shareCookieName(found.table.id), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  })
  redirect(`/s/${found.space.slug}/t/${found.table.id}` as Route)
}
