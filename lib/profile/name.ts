import { z } from "zod"

export const displayNameSchema = z.string().trim().min(2).max(40)

export const DISPLAY_NAME_ERROR = "Enter a name between 2 and 40 characters."

interface NameSubject {
  isAnonymous?: boolean | null
}

export function needsDisplayName(subject: NameSubject | null | undefined) {
  return !subject || !!subject.isAnonymous
}
