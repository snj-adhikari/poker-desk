import "server-only"

import { and, asc, eq, gt, isNull } from "drizzle-orm"

import { db } from "@/lib/db/client"
import { invite, space } from "@/lib/db/schema"

import { hashToken } from "./token"

export async function findInvite(token: string) {
  const [row] = await db
    .select({
      id: invite.id,
      role: invite.role,
      expiresAt: invite.expiresAt,
      acceptedAt: invite.acceptedAt,
      spaceId: space.id,
      spaceName: space.name,
      slug: space.slug,
    })
    .from(invite)
    .innerJoin(space, eq(space.id, invite.spaceId))
    .where(eq(invite.tokenHash, hashToken(token)))
    .limit(1)
  return row ?? null
}

export async function listActiveInvites(spaceId: string) {
  return db
    .select({
      id: invite.id,
      email: invite.email,
      role: invite.role,
      expiresAt: invite.expiresAt,
    })
    .from(invite)
    .where(
      and(
        eq(invite.spaceId, spaceId),
        isNull(invite.acceptedAt),
        gt(invite.expiresAt, new Date()),
      ),
    )
    .orderBy(asc(invite.expiresAt))
}
