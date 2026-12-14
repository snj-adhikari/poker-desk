"use server"

import { eq } from "drizzle-orm"
import { cookies } from "next/headers"

import { db } from "@/lib/db/client"
import { user } from "@/lib/db/schema"
import { publishChat } from "@/lib/realtime/server"
import { requireTableUser } from "@/lib/session"
import type { ActionState } from "@/lib/spaces/actions"
import { canJoinTable, shareCookieName } from "@/lib/tables/access"
import { cleanBody, type ChatMessage } from "./message"
import { chatLimiter } from "./rate-limit"

export async function sendChatMessage(
  slug: string,
  tableId: string,
  body: string,
): Promise<ActionState> {
  const viewer = await requireTableUser(`/s/${slug}/t/${tableId}`)
  const text = cleanBody(body)
  if (!text) return { error: "Write a message first" }
  const token = (await cookies()).get(shareCookieName(tableId))?.value
  const found = await canJoinTable(slug, tableId, viewer, token)
  if (!found) return { error: "You cannot see this table" }
  if (!chatLimiter.allow(viewer.id))
    return { error: "Slow down, one message per second" }
  const [sender] = await db
    .select({
      name: user.name,
      seed: user.avatarSeed,
      style: user.avatarStyle,
    })
    .from(user)
    .where(eq(user.id, viewer.id))
    .limit(1)
  const name = sender?.name || "Player"
  const message: ChatMessage = {
    id: crypto.randomUUID(),
    kind: "user",
    userId: viewer.id,
    name,
    seed: sender?.seed ?? name,
    ...(sender?.style ? { style: sender.style } : {}),
    body: text,
    at: Date.now(),
  }
  return (await publishChat(found.table.id, message))
    ? {}
    : { error: "Chat is unavailable right now" }
}
