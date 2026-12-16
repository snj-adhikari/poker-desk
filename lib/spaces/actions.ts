"use server"

import { and, eq, like, or } from "drizzle-orm"
import type { Route } from "next"
import { refresh, revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { db } from "@/lib/db/client"
import { pokerTable, space, spaceMember } from "@/lib/db/schema"
import { requireFreshUser, requireUser } from "@/lib/session"
import { getSpaceBySlug } from "@/lib/spaces/queries"
import {
  DEFAULT_DECK,
  roleSchema,
  spaceSchema,
  tableSchema,
} from "@/lib/spaces/schemas"
import { slugify, uniqueSlug } from "@/lib/spaces/slug"
import type { Role } from "@/lib/types"

export type ActionState = { error?: string }

const CANNOT_RENAME = "You can't rename that"

const isUniqueViolation = (e: unknown) =>
  (e as { cause?: { code?: string } })?.cause?.code === "23505" ||
  (e as { code?: string })?.code === "23505"

export async function createSpace(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser("/spaces")
  const parsed = spaceSchema.safeParse({ name: formData.get("name") })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const base = slugify(parsed.data.name)
  let slug: string
  try {
    slug = await db.transaction(async (tx) => {
      const taken = await tx
        .select({ slug: space.slug })
        .from(space)
        .where(or(eq(space.slug, base), like(space.slug, `${base}-%`)))
      const slug = uniqueSlug(
        base,
        taken.map((t) => t.slug),
      )
      const [created] = await tx
        .insert(space)
        .values({
          name: parsed.data.name,
          slug,
          unit: "hours",
          deck: DEFAULT_DECK,
          createdBy: user.id,
        })
        .returning({ id: space.id })
      await tx
        .insert(spaceMember)
        .values({ spaceId: created.id, userId: user.id, role: "admin" })
      return slug
    })
  } catch (e) {
    if (isUniqueViolation(e))
      return { error: "That name was just taken, please try again" }
    throw e
  }

  revalidatePath("/spaces")
  redirect(`/s/${slug}` as Route)
}

export async function createTable(
  spaceSlug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser(`/s/${spaceSlug}`)
  const found = await getSpaceBySlug(spaceSlug, user.id)
  if (!found) return { error: "You are not a member of this space" }
  const parsed = tableSchema.safeParse({ name: formData.get("name") })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const [table] = await db
    .insert(pokerTable)
    .values({
      spaceId: found.id,
      name: parsed.data.name,
      visibility: "invite",
      dealerId: user.id,
      createdBy: user.id,
    })
    .returning({ id: pokerTable.id })

  revalidatePath(`/s/${found.slug}`)
  redirect(`/s/${found.slug}/t/${table.id}` as Route)
}

export async function renameSpace(
  spaceSlug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireFreshUser(`/s/${spaceSlug}`)
  const parsed = spaceSchema.safeParse({ name: formData.get("name") })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const renamed = await db
    .update(space)
    .set({ name: parsed.data.name })
    .where(and(eq(space.slug, spaceSlug), eq(space.createdBy, user.id)))
    .returning({ id: space.id })
  if (!renamed.length) return { error: CANNOT_RENAME }

  revalidatePath("/spaces")
  revalidatePath(`/s/${spaceSlug}`, "layout")
  return {}
}

export async function renameTable(
  spaceSlug: string,
  tableId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireFreshUser(`/s/${spaceSlug}/t/${tableId}`)
  const parsed = tableSchema.safeParse({ name: formData.get("name") })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const found = await getSpaceBySlug(spaceSlug, user.id)
  if (!found) return { error: CANNOT_RENAME }
  const renamed = await db
    .update(pokerTable)
    .set({ name: parsed.data.name })
    .where(
      and(
        eq(pokerTable.id, tableId),
        eq(pokerTable.spaceId, found.id),
        eq(pokerTable.createdBy, user.id),
      ),
    )
    .returning({ id: pokerTable.id })
  if (!renamed.length) return { error: CANNOT_RENAME }

  revalidatePath(`/s/${spaceSlug}`, "layout")
  return {}
}

async function changeMember(
  spaceSlug: string,
  userId: string,
  role: Role | null,
): Promise<ActionState> {
  const me = await requireFreshUser(`/s/${spaceSlug}/settings`)
  const found = await getSpaceBySlug(spaceSlug, me.id)
  if (found?.role !== "admin") return { error: "Only admins can do that" }

  const error = await db.transaction(async (tx) => {
    const admins = await tx
      .select({ userId: spaceMember.userId })
      .from(spaceMember)
      .where(
        and(eq(spaceMember.spaceId, found.id), eq(spaceMember.role, "admin")),
      )
      .for("update")
    const targetIsAdmin = admins.some((a) => a.userId === userId)
    if (targetIsAdmin && role !== "admin" && admins.length === 1)
      return "A space needs at least one admin"

    const target = and(
      eq(spaceMember.spaceId, found.id),
      eq(spaceMember.userId, userId),
    )
    const changed = role
      ? await tx.update(spaceMember).set({ role }).where(target).returning()
      : await tx.delete(spaceMember).where(target).returning()
    return changed.length ? undefined : "That member is no longer here"
  })
  if (error) return { error }

  refresh()
  return {}
}

export async function setMemberRole(
  spaceSlug: string,
  userId: string,
  role: Role,
): Promise<ActionState> {
  const parsed = roleSchema.safeParse(role)
  if (!parsed.success) return { error: "Unknown role" }
  return changeMember(spaceSlug, userId, parsed.data)
}

export async function removeMember(
  spaceSlug: string,
  userId: string,
): Promise<ActionState> {
  return changeMember(spaceSlug, userId, null)
}
