"use server"

import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { avatarSelectionSchema } from "@/lib/avatar"
import { db } from "@/lib/db/client"
import { user } from "@/lib/db/schema"
import { getFreshSession } from "@/lib/session"

export async function saveAvatar(input: unknown): Promise<{ error?: string }> {
  const session = await getFreshSession()
  if (!session || session.user.isAnonymous)
    return { error: "Sign in to save your avatar." }
  const selection = avatarSelectionSchema.safeParse(input)
  if (!selection.success)
    return { error: "Choose a valid avatar and try again." }
  try {
    const updated = await db
      .update(user)
      .set({
        avatarSeed: selection.data.seed,
        avatarStyle: selection.data.style,
        avatarOptions: null,
      })
      .where(eq(user.id, session.user.id))
      .returning({ id: user.id })
    if (!updated.length) return { error: "Your account could not be found." }
  } catch {
    return { error: "Avatar could not be saved. Try again." }
  }
  revalidatePath("/", "layout")
  return {}
}

export async function saveDisplayName(
  input: unknown,
): Promise<{ error?: string }> {
  const session = await getFreshSession()
  if (!session || session.user.isAnonymous)
    return { error: "Sign in to update your name." }
  if (typeof input !== "string") return { error: "Invalid input." }
  const trimmed = input.trim()
  if (trimmed.length < 1 || trimmed.length > 40)
    return { error: "Name must be between 1 and 40 characters." }
  try {
    const updated = await db
      .update(user)
      .set({ name: trimmed })
      .where(eq(user.id, session.user.id))
      .returning({ id: user.id })
    if (!updated.length) return { error: "Your account could not be found." }
  } catch {
    return { error: "Name could not be saved. Try again." }
  }
  revalidatePath("/", "layout")
  return {}
}
