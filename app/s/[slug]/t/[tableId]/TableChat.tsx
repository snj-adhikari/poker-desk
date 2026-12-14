"use client"

import { useState } from "react"

import { ChatPanel } from "@/components/ui/ChatPanel"
import { toast } from "@/components/ui/Toast"
import { sendChatMessage } from "@/lib/chat/actions"
import { useTableChat } from "./useTableChat"

interface Props {
  slug: string
  tableId: string
  currentUserId: string
}

export function TableChat({ slug, tableId, currentUserId }: Props) {
  const [open, setOpen] = useState(false)
  const { messages, status, unread, markRead } = useTableChat({
    enabled: true,
    slug,
    tableId,
    userId: currentUserId,
    open,
  })

  async function send(body: string) {
    const { error } = await sendChatMessage(slug, tableId, body)
    if (error) toast.error(error)
    return !error
  }

  return (
    <ChatPanel
      messages={messages}
      currentUserId={currentUserId}
      open={open}
      onOpenChange={(next) => {
        markRead()
        setOpen(next)
      }}
      unread={unread}
      unavailable={status === "unavailable"}
      onSend={send}
    />
  )
}
