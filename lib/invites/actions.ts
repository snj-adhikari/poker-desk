"use server"

import { and, eq, gt, isNull } from "drizzle-orm"
import type { Route } from "next"
import { refresh } from "next/cache"
import { redirect } from "next/navigation"

import { db } from "@/lib/db/client"
import { invite, spaceMember } from "@/lib/db/schema"
import { requireFreshUser, requireUser } from "@/lib/session"
import type { ActionState } from "@/lib/spaces/actions"
import { getSpaceBySlug } from "@/lib/spaces/queries"
import { inviteSchema } from "@/lib/spaces/schemas"

import { findInvite } from "./queries"
import { expiresAfter, hashToken, inviteState, newInviteToken } from "./token"

export type CreateInviteState = ActionState & { token?: string }

export async function createInvite(
  spaceSlug: string,
  _prev: CreateInviteState,
  formData: FormData,
): Promise<CreateInviteState> {
  const me = await requireFreshUser(`/s/${spaceSlug}/settings`)
  const found = await getSpaceBySlug(spaceSlug, me.id)
  if (found?.role !== "admin") return { error: "Only admins can do that" }
  const parsed = inviteSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("admin") ? "admin" : "member",
    days: formData.get("days"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const token = newInviteToken()
  await db.insert(invite).values({
    spaceId: found.id,
    email: parsed.data.email,
    role: parsed.data.role,
    tokenHash: hashToken(token),
    expiresAt: expiresAfter(parsed.data.days),
    createdBy: me.id,
  })

  refresh()
  return { token }
}

export async function revokeInvite(
  spaceSlug: string,
  inviteId: string,
): Promise<ActionState> {
  const me = await requireFreshUser(`/s/${spaceSlug}/settings`)
  const found = await getSpaceBySlug(spaceSlug, me.id)
  if (found?.role !== "admin") return { error: "Only admins can do that" }

  const removed = await db
    .delete(invite)
    .where(and(eq(invite.id, inviteId), eq(invite.spaceId, found.id)))
    .returning({ id: invite.id })
  if (!removed.length) return { error: "That invite is no longer active" }

  refresh()
  return {}
}

export async function acceptInvite(token: string): Promise<ActionState> {
  const me = await requireUser(`/invite/${encodeURIComponent(token)}`)
  const found = await findInvite(token)
  if (!found) return { error: "This invite is no longer valid" }
  const href = `/s/${found.slug}` as Route
  if (await getSpaceBySlug(found.slug, me.id)) redirect(href)
  if (inviteState(found) !== "valid")
    return { error: "This invite is no longer valid" }

  const joined = await db.transaction(async (tx) => {
    const claimed = await tx
      .update(invite)
      .set({ acceptedAt: new Date() })
      .where(
        and(
          eq(invite.id, found.id),
          isNull(invite.acceptedAt),
          gt(invite.expiresAt, new Date()),
        ),
      )
      .returning({ id: invite.id })
    if (!claimed.length) return false
    await tx
      .insert(spaceMember)
      .values({ spaceId: found.spaceId, userId: me.id, role: found.role })
      .onConflictDoNothing()
    return true
  })
  if (!joined) return { error: "This invite is no longer valid" }

  redirect(href)
}
