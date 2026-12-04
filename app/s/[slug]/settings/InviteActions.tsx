"use client"

import { useActionState, useTransition } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { toast } from "@/components/ui/Toast"
import { createInvite, revokeInvite } from "@/lib/invites/actions"
import styles from "../../../shell.module.css"

export function CreateInvite({ spaceSlug }: { spaceSlug: string }) {
  const [state, formAction, pending] = useActionState(
    createInvite.bind(null, spaceSlug),
    {},
  )
  const link = state.token
    ? `${window.location.origin}/invite/${state.token}`
    : undefined

  return (
    <form action={formAction} className={styles.section}>
      <div className={styles.wrap}>
        <Input
          name="email"
          type="email"
          label="Email"
          hint="Who the invite is for"
          required
          className={styles.grow}
          error={state.error}
        />
        <Input
          name="days"
          type="number"
          label="Expires in (days)"
          min={1}
          max={30}
          defaultValue={7}
          required
        />
      </div>
      <div className={styles.wrap}>
        <label>
          <input type="checkbox" name="admin" /> Join as admin
        </label>
        <Button type="submit" disabled={pending}>
          Create invite link
        </Button>
      </div>
      {link && (
        <Input
          label="Invite link"
          hint="Copy it now, it is shown only once and works for one person"
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </form>
  )
}

export function RevokeInvite({
  spaceSlug,
  inviteId,
}: {
  spaceSlug: string
  inviteId: string
}) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      size="sm"
      variant="danger"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const { error } = await revokeInvite(spaceSlug, inviteId)
          if (error) toast.error(error)
        })
      }
    >
      Revoke
    </Button>
  )
}
