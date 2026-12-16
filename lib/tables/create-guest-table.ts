"use server"

import { and, eq } from "drizzle-orm"
import type { Route } from "next"
import { redirect } from "next/navigation"

import { db } from "@/lib/db/client"
import { pokerTable, space, spaceMember, user } from "@/lib/db/schema"
import { needsDisplayName } from "@/lib/profile/name"
import { getSession } from "@/lib/session"
import { DEFAULT_DECK, tableSchema } from "@/lib/spaces/schemas"
import { guestNameSchema } from "./share"

export async function createGuestTable(name: string, tableName: string) {
  const session = await getSession()
  if (!session) return { error: "Your session has ended. Try again." }
  const parsedTable = tableSchema.safeParse({ name: tableName })
  if (!parsedTable.success)
    return { error: parsedTable.error.issues[0].message }
  const parsedName = guestNameSchema.safeParse(name)
  if (needsDisplayName(session.user) && !parsedName.success)
    return { error: "Enter a name between 2 and 24 characters" }

  const slug = `room-${crypto.randomUUID()}`
  const tableId = await db.transaction(async (tx) => {
    if (needsDisplayName(session.user) && parsedName.success)
      await tx
        .update(user)
        .set({ name: parsedName.data })
        .where(and(eq(user.id, session.user.id), eq(user.isAnonymous, true)))
    const [createdSpace] = await tx
      .insert(space)
      .values({
        name: parsedTable.data.name.slice(0, 40),
        slug,
        unit: "hours",
        deck: DEFAULT_DECK,
        createdBy: session.user.id,
      })
      .returning({ id: space.id })
    await tx.insert(spaceMember).values({
      spaceId: createdSpace.id,
      userId: session.user.id,
      role: "admin",
    })
    const [table] = await tx
      .insert(pokerTable)
      .values({
        spaceId: createdSpace.id,
        name: parsedTable.data.name,
        visibility: "public",
        dealerId: session.user.id,
        createdBy: session.user.id,
      })
      .returning({ id: pokerTable.id })
    return table.id
  })

  redirect(`/s/${slug}/t/${tableId}` as Route)
}
