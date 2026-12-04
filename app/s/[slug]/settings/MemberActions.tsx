"use client"

import { useTransition } from "react"
import { Button } from "@/components/ui/Button"
import { toast } from "@/components/ui/Toast"
import {
  removeMember,
  setMemberRole,
  type ActionState,
} from "@/lib/spaces/actions"
import type { Role } from "@/lib/types"
import styles from "../../../shell.module.css"

type Props = { spaceSlug: string; userId: string; role: Role }

export function MemberActions({ spaceSlug, userId, role }: Props) {
  const next = role === "admin" ? "member" : "admin"
  const [pending, startTransition] = useTransition()

  const run = (action: () => Promise<ActionState>) =>
    startTransition(async () => {
      const { error } = await action()
      if (error) toast.error(error)
    })

  return (
    <div className={styles.wrap}>
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() => run(() => setMemberRole(spaceSlug, userId, next))}
      >
        {next === "admin" ? "Make admin" : "Make member"}
      </Button>
      <Button
        size="sm"
        variant="danger"
        disabled={pending}
        onClick={() => run(() => removeMember(spaceSlug, userId))}
      >
        Remove
      </Button>
    </div>
  )
}
