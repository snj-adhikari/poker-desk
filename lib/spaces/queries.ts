import "server-only"

import { and, asc, count, eq, exists, or, sql, type SQL } from "drizzle-orm"

import { db } from "@/lib/db/client"
import {
  pokerTable,
  argument,
  round,
  space,
  spaceMember,
  tableInvite,
  ticket,
  user,
  vote,
} from "@/lib/db/schema"

export async function listMySpaces(userId: string) {
  const memberCount = db
    .select({ spaceId: spaceMember.spaceId, n: count().as("n") })
    .from(spaceMember)
    .groupBy(spaceMember.spaceId)
    .as("member_count")

  return db
    .select({
      id: space.id,
      name: space.name,
      slug: space.slug,
      role: spaceMember.role,
      createdBy: space.createdBy,
      memberCount: memberCount.n,
    })
    .from(spaceMember)
    .innerJoin(space, eq(space.id, spaceMember.spaceId))
    .innerJoin(memberCount, eq(memberCount.spaceId, space.id))
    .where(eq(spaceMember.userId, userId))
    .orderBy(asc(space.name))
}

export async function getSpaceBySlug(slug: string, userId: string) {
  const [row] = await db
    .select({ space, role: spaceMember.role })
    .from(space)
    .innerJoin(
      spaceMember,
      and(eq(spaceMember.spaceId, space.id), eq(spaceMember.userId, userId)),
    )
    .where(eq(space.slug, slug))
    .limit(1)
  return row ? { ...row.space, role: row.role } : null
}

export async function listMembers(spaceId: string) {
  return db
    .select({
      userId: user.id,
      name: user.name,
      image: user.image,
      avatarSeed: user.avatarSeed,
      avatarStyle: user.avatarStyle,
      role: spaceMember.role,
    })
    .from(spaceMember)
    .innerJoin(user, eq(user.id, spaceMember.userId))
    .where(eq(spaceMember.spaceId, spaceId))
    .orderBy(asc(spaceMember.role), asc(user.name))
}

export async function listTablePeople(
  tableId: string,
  dealerId: string | null,
  viewerId: string,
) {
  const participants = (personId: typeof vote.userId) =>
    exists(
      db
        .select()
        .from(vote)
        .innerJoin(round, eq(round.id, vote.roundId))
        .leftJoin(ticket, eq(ticket.id, round.ticketId))
        .where(
          and(
            or(eq(ticket.tableId, tableId), eq(round.tableId, tableId)),
            eq(personId, user.id),
          ),
        ),
    )
  const authors = exists(
    db
      .select()
      .from(argument)
      .innerJoin(round, eq(round.id, argument.roundId))
      .leftJoin(ticket, eq(ticket.id, round.ticketId))
      .where(
        and(
          or(eq(ticket.tableId, tableId), eq(round.tableId, tableId)),
          eq(argument.userId, user.id),
        ),
      ),
  )
  return db
    .select({
      userId: user.id,
      name: user.name,
      avatarSeed: user.avatarSeed,
      avatarStyle: user.avatarStyle,
    })
    .from(user)
    .where(
      or(
        eq(user.id, viewerId),
        dealerId ? eq(user.id, dealerId) : undefined,
        participants(vote.userId),
        authors,
      ),
    )
}

export async function listTables(
  spaceId: string | SQL<string>,
  userId: string,
  tableId?: string,
) {
  const membership = (adminOnly: boolean) =>
    exists(
      db
        .select()
        .from(spaceMember)
        .where(
          and(
            eq(spaceMember.spaceId, spaceId),
            eq(spaceMember.userId, userId),
            adminOnly ? eq(spaceMember.role, "admin") : undefined,
          ),
        ),
    )

  return db
    .select({
      id: pokerTable.id,
      name: pokerTable.name,
      kind: pokerTable.kind,
      status: pokerTable.status,
      visibility: pokerTable.visibility,
      dealerId: pokerTable.dealerId,
      createdBy: pokerTable.createdBy,
    })
    .from(pokerTable)
    .where(
      and(
        eq(pokerTable.spaceId, spaceId),
        tableId ? eq(pokerTable.id, tableId) : undefined,
        membership(false),
        or(
          membership(true),
          eq(pokerTable.visibility, "public"),
          eq(pokerTable.dealerId, userId),
          exists(
            db
              .select()
              .from(tableInvite)
              .where(
                and(
                  eq(tableInvite.tableId, pokerTable.id),
                  or(
                    eq(tableInvite.userId, userId),
                    exists(
                      db
                        .select()
                        .from(user)
                        .where(
                          and(
                            eq(user.id, userId),
                            eq(user.emailVerified, true),
                            eq(
                              sql`lower(${user.email})`,
                              sql`lower(${tableInvite.email})`,
                            ),
                          ),
                        ),
                    ),
                  ),
                ),
              ),
          ),
        ),
      ),
    )
    .orderBy(asc(pokerTable.createdAt))
}

export async function getTable(slug: string, tableId: string, userId: string) {
  const spaceIdOfSlug = sql<string>`(select ${space.id} from ${space} where ${space.slug} = ${slug})`
  const [found, [table]] = await Promise.all([
    getSpaceBySlug(slug, userId),
    listTables(spaceIdOfSlug, userId, tableId),
  ])
  return found && table ? { space: found, table } : null
}

export async function listTickets(tableId: string) {
  return db
    .select()
    .from(ticket)
    .where(eq(ticket.tableId, tableId))
    .orderBy(asc(ticket.order), asc(ticket.id))
}
