"use client"

import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import inputStyles from "@/components/ui/Input.module.css"
import utilStyles from "@/styles/utilities.module.css"
import type { TicketInput } from "@/lib/tables/schemas"
import type { Ticket } from "@/lib/types"
import styles from "./table.module.css"

interface Props {
  ticket?: Ticket
  submitLabel: string
  disabled?: boolean
  onSubmit: (input: TicketInput) => void
}

export function TicketForm({ ticket, submitLabel, disabled, onSubmit }: Props) {
  return (
    <form
      className={styles.post}
      action={(data) =>
        onSubmit({
          title: String(data.get("title") ?? ""),
          description: String(data.get("description") ?? ""),
          jiraKey: String(data.get("jiraKey") ?? ""),
          url: String(data.get("url") ?? ""),
        })
      }
    >
      <Input
        label="Title"
        name="title"
        required
        maxLength={200}
        defaultValue={ticket?.title}
      />
      <label className={inputStyles.wrapper}>
        <span className={inputStyles.label}>Details (optional)</span>
        <textarea
          name="description"
          maxLength={5000}
          defaultValue={ticket?.description}
          className={`${inputStyles.input} ${styles.detailsInput} ${utilStyles.focusRing}`}
          rows={3}
        />
      </label>
      <Input label="Jira key" name="jiraKey" defaultValue={ticket?.jiraKey} />
      <Input label="Link" name="url" type="url" defaultValue={ticket?.url} />
      <Button type="submit" variant="secondary" disabled={disabled}>
        {submitLabel}
      </Button>
    </form>
  )
}
