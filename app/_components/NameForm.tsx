"use client"

import { Pencil } from "lucide-react"
import { useActionState, useId, useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Modal } from "@/components/ui/Modal"
import type { ActionState } from "@/lib/spaces/actions"

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>
  trigger: string
  title: string
  label: string
  hint: string
  maxLength: number
  defaultValue?: string
  rename?: boolean
}

export function NameForm({
  action,
  trigger,
  title,
  label,
  hint,
  maxLength,
  defaultValue,
  rename,
}: Props) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(
    async (prev: ActionState, formData: FormData) => {
      const result = await action(prev, formData)
      if (!result.error) setOpen(false)
      return result
    },
    {},
  )
  const formId = useId()

  return (
    <>
      {rename ? (
        <Button
          variant="ghost"
          size="sm"
          icon={<Pencil size={16} aria-hidden="true" />}
          aria-label={`${trigger}: ${defaultValue}`}
          onClick={() => setOpen(true)}
        />
      ) : (
        <Button onClick={() => setOpen(true)}>{trigger}</Button>
      )}
      <Modal
        open={open}
        title={title}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form={formId} disabled={pending}>
              {trigger}
            </Button>
          </>
        }
      >
        <form id={formId} action={formAction}>
          <Input
            name="name"
            label={label}
            hint={hint}
            required
            minLength={2}
            maxLength={maxLength}
            defaultValue={defaultValue}
            error={state.error}
          />
        </form>
      </Modal>
    </>
  )
}
