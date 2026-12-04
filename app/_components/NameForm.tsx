"use client"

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
}

export function NameForm({
  action,
  trigger,
  title,
  label,
  hint,
  maxLength,
}: Props) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(action, {})
  const formId = useId()

  return (
    <>
      <Button onClick={() => setOpen(true)}>{trigger}</Button>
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
            error={state.error}
          />
        </form>
      </Modal>
    </>
  )
}
