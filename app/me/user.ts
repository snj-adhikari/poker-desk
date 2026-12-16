import "server-only"

import { eq } from "drizzle-orm"
import { notFound } from "next/navigation"
import { db } from "@/lib/db/client"
import { user } from "@/lib/db/schema"
import { requireUser } from "@/lib/session"

export async function getProfileUser(path: string) {
  const sessionUser = await requireUser(path)
  const [profile] = await db
    .select({
      id: user.id,
      name: user.name,
      seed: user.avatarSeed,
      style: user.avatarStyle,
    })
    .from(user)
    .where(eq(user.id, sessionUser.id))
    .limit(1)
  if (!profile) notFound()
  return profile
}
