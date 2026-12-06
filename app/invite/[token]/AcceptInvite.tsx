"use client"

import { useTransition } from "react"
import { Button } from "@/components/ui/Button"
import { toast } from "@/components/ui/Toast"
import { acceptInvite } from "@/lib/invites/actions"

export function AcceptInvite({ token }: { token: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const { error } = await acceptInvite(token)
          if (error) toast.error(error)
        })
      }
    >
      Accept invite
    </Button>
  )
}
