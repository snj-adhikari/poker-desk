import { z } from "zod"

const blankToUndefined = (v: unknown) =>
  typeof v === "string" && !v.trim() ? undefined : v

const id = z.uuid()
const cardValue = z.string().min(1).max(16)

export const ticketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Add a title")
    .max(200, "Use 200 characters or fewer"),
  description: z.preprocess(
    blankToUndefined,
    z.string().trim().max(5000, "Use 5,000 characters or fewer").optional(),
  ),
  jiraKey: z.preprocess(
    blankToUndefined,
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z][A-Z0-9]*-\d+$/, "Use a key like ABC-123")
      .optional(),
  ),
  url: z.preprocess(
    blankToUndefined,
    z
      .url({ protocol: /^https?$/, message: "Use an http or https link" })
      .optional(),
  ),
})
export type TicketInput = z.input<typeof ticketSchema>

export const ticketIdSchema = id
export const roundIdSchema = id

export const voteSchema = z.object({
  roundId: id.nullable(),
  value: cardValue,
  confidence: z.int().min(1).max(3).optional(),
})

export const estimateSchema = z.object({ roundId: id, value: cardValue })

export const argumentSchema = z.object({
  roundId: id,
  body: z
    .string()
    .trim()
    .min(1, "Write something first")
    .max(280, "Use 280 characters or fewer"),
})
