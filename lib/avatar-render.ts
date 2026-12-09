import { createAvatar } from "@dicebear/core"
import {
  adventurer,
  avataaars,
  bottts,
  funEmoji,
  lorelei,
  notionists,
  thumbs,
} from "@dicebear/collection"
import { avatarSelectionSchema } from "./avatar"

const styles = {
  adventurer: (seed: string) => createAvatar(adventurer, { seed }),
  avataaars: (seed: string) => createAvatar(avataaars, { seed }),
  bottts: (seed: string) => createAvatar(bottts, { seed }),
  funEmoji: (seed: string) => createAvatar(funEmoji, { seed }),
  lorelei: (seed: string) => createAvatar(lorelei, { seed }),
  notionists: (seed: string) => createAvatar(notionists, { seed }),
  thumbs: (seed: string) => createAvatar(thumbs, { seed }),
}

export function avatarDataUri(seed?: string | null, style?: string | null) {
  const parsed = avatarSelectionSchema.safeParse({ seed, style })
  if (!parsed.success) return undefined
  const svg = styles[parsed.data.style](parsed.data.seed).toString()
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
