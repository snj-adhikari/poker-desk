import { HOURS_DECK } from "@/lib/cards"
import { z } from "zod"

const name = (max: number) =>
  z
    .string()
    .trim()
    .min(2, "Use 2 or more characters")
    .max(max, `Use ${max} characters or fewer`)

export const spaceSchema = z.object({ name: name(40) })
export const tableSchema = z.object({ name: name(60) })
export const roleSchema = z.enum(["admin", "member"])
export const inviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address")),
  role: roleSchema,
  days: z.coerce
    .number()
    .int()
    .min(1, "Use 1 to 30 days")
    .max(30, "Use 1 to 30 days"),
})

export const DEFAULT_DECK = HOURS_DECK
