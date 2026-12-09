import type * as collection from "@dicebear/collection"
import { z } from "zod"

export type AvatarStyle = keyof typeof collection

export const AVATAR_STYLES = [
  "adventurer",
  "avataaars",
  "bottts",
  "funEmoji",
  "lorelei",
  "notionists",
  "thumbs",
] as const satisfies readonly AvatarStyle[]

export const avatarSelectionSchema = z.strictObject({
  seed: z
    .string()
    .min(1)
    .max(128)
    .refine((value) => value.trim().length > 0),
  style: z.enum(AVATAR_STYLES),
})

export function randomAvatarStyle(): (typeof AVATAR_STYLES)[number] {
  return AVATAR_STYLES[Math.floor(Math.random() * AVATAR_STYLES.length)]
}

type AvatarFields = { avatarSeed?: string | null; avatarStyle?: string | null }

export function withAvatarDefaults<T extends Record<string, unknown>>(
  user: T & AvatarFields,
): T & AvatarFields {
  if (user.avatarSeed) return user
  return {
    ...user,
    avatarSeed: crypto.randomUUID(),
    avatarStyle: randomAvatarStyle(),
  }
}
