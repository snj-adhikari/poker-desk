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

export const DEFAULT_DECK = [
  "1",
  "2",
  "3",
  "5",
  "8",
  "13",
  "21",
  "34",
  "?",
  "coffee",
]
