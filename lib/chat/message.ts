import { z } from "zod"

export const MAX_LENGTH = 500
export const DEALER_NAME = "Dealer"

const whitespaceAndControl = /[\u0000-\u001f\u007f\s]+/g

export function cleanBody(raw: unknown) {
  if (typeof raw !== "string") return ""
  return [...raw.replace(whitespaceAndControl, " ").trim()]
    .slice(0, MAX_LENGTH)
    .join("")
    .trim()
}

const messageSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(["user", "bot"]),
  userId: z.string().max(128).optional(),
  name: z.string().min(1).max(100),
  seed: z.string().max(200).optional(),
  style: z.string().max(50).optional(),
  body: z.string().min(1).max(MAX_LENGTH),
  at: z.number().int().positive(),
})

export type ChatMessage = z.infer<typeof messageSchema>

export function parseChatMessage(data: unknown): ChatMessage | null {
  const parsed = messageSchema.safeParse(data)
  if (!parsed.success) return null
  if (parsed.data.kind === "user" && !parsed.data.userId) return null
  return parsed.data
}

export function mergeMessages(
  current: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] {
  const known = new Set(current.map((m) => m.id))
  const fresh = incoming.filter((m) => !known.has(m.id))
  if (!fresh.length) return current
  return [...current, ...fresh].sort((a, b) => a.at - b.at)
}
