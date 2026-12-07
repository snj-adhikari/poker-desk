import { z } from "zod"

import { hashToken } from "@/lib/invites/token"

export const guestNameSchema = z.string().trim().min(2).max(24)

export function permitsShareLink(
  table: {
    visibility: "invite" | "public"
    status: "open" | "closed"
    shareTokenHash: string | null
  },
  token: string | undefined,
) {
  return (
    !!token &&
    table.visibility === "public" &&
    table.status === "open" &&
    table.shareTokenHash === hashToken(token)
  )
}
