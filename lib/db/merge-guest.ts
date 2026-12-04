import "server-only"

import { and, eq, notExists, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { db } from "./client"
import {
  argument,
  invite,
  jiraConnection,
  pokerTable,
  space,
  spaceMember,
  tableInvite,
  user,
  vote,
} from "./schema"

type Guest = {
  id: string
  avatarSeed?: string | null
  avatarStyle?: string | null
  avatarOptions?: unknown
}

/**
 * Moves everything a guest owns onto the account they signed in with.
 * Rows that would clash with the account's own (same round vote, same space
 * membership) stay on the guest and are removed when the guest is deleted.
 */
export async function mergeGuestInto(guest: Guest, userId: string) {
  const guestId = guest.id
  if (guestId === userId) return

  await db.transaction(async (tx) => {
    const ownVote = alias(vote, "own_vote")
    await tx
      .update(vote)
      .set({ userId })
      .where(
        and(
          eq(vote.userId, guestId),
          notExists(
            tx
              .select({ one: sql`1` })
              .from(ownVote)
              .where(
                and(
                  eq(ownVote.roundId, vote.roundId),
                  eq(ownVote.userId, userId),
                ),
              ),
          ),
        ),
      )

    const ownMember = alias(spaceMember, "own_member")
    await tx
      .update(spaceMember)
      .set({ userId })
      .where(
        and(
          eq(spaceMember.userId, guestId),
          notExists(
            tx
              .select({ one: sql`1` })
              .from(ownMember)
              .where(
                and(
                  eq(ownMember.spaceId, spaceMember.spaceId),
                  eq(ownMember.userId, userId),
                ),
              ),
          ),
        ),
      )

    await tx
      .update(argument)
      .set({ userId })
      .where(eq(argument.userId, guestId))
    await tx
      .update(tableInvite)
      .set({ userId })
      .where(eq(tableInvite.userId, guestId))
    await tx
      .update(tableInvite)
      .set({ invitedBy: userId })
      .where(eq(tableInvite.invitedBy, guestId))
    await tx
      .update(space)
      .set({ createdBy: userId })
      .where(eq(space.createdBy, guestId))
    await tx
      .update(invite)
      .set({ createdBy: userId })
      .where(eq(invite.createdBy, guestId))
    await tx
      .update(pokerTable)
      .set({ createdBy: userId })
      .where(eq(pokerTable.createdBy, guestId))
    await tx
      .update(pokerTable)
      .set({ dealerId: userId })
      .where(eq(pokerTable.dealerId, guestId))
    await tx
      .update(jiraConnection)
      .set({ connectedBy: userId })
      .where(eq(jiraConnection.connectedBy, guestId))

    if (guest.avatarSeed) {
      await tx
        .update(user)
        .set({
          avatarSeed: guest.avatarSeed,
          avatarStyle: guest.avatarStyle,
          avatarOptions: guest.avatarOptions,
        })
        .where(eq(user.id, userId))
    }
  })
}
