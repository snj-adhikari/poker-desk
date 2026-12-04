"use client"

import { Button } from "@/components/ui/Button"
import { toast } from "@/components/ui/Toast"

export function MockButton({
  message,
  ...rest
}: { message: string } & React.ComponentProps<typeof Button>) {
  return <Button {...rest} onClick={() => toast(message)} />
}
