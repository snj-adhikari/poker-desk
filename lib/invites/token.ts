import { createHash, randomBytes } from "node:crypto"

const DAY_MS = 86_400_000

export const newInviteToken = () => randomBytes(32).toString("base64url")

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex")

export const expiresAfter = (days: number, now = new Date()) =>
  new Date(now.getTime() + days * DAY_MS)

export type InviteState = "valid" | "accepted" | "expired"

export function inviteState(
  invite: { expiresAt: Date; acceptedAt: Date | null },
  now = new Date(),
): InviteState {
  if (invite.acceptedAt) return "accepted"
  return invite.expiresAt > now ? "valid" : "expired"
}
