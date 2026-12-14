"use client"

import { useEffect, useRef, useState } from "react"

import {
  mergeMessages,
  parseChatMessage,
  type ChatMessage,
} from "@/lib/chat/message"
import {
  CHAT_HISTORY_LIMIT,
  CHAT_MESSAGE,
  chatChannel,
} from "@/lib/realtime/channel"

type Options = {
  enabled: boolean
  slug: string
  tableId: string
  userId: string
  open: boolean
}

export type ChatStatus = "connecting" | "ready" | "unavailable"

export function useTableChat({
  enabled,
  slug,
  tableId,
  userId,
  open,
}: Options) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [status, setStatus] = useState<ChatStatus>("connecting")
  const [unread, setUnread] = useState(0)
  const openRef = useRef(open)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    if (!enabled) return
    const authUrl = new URL("/api/ably/token", location.href)
    authUrl.search = new URLSearchParams({ slug, tableId }).toString()
    const seen = new Set<string>()
    let closed = false
    let close = () => {}

    const take = (data: unknown) => {
      const message = parseChatMessage(data)
      if (!message || seen.has(message.id)) return null
      seen.add(message.id)
      return message
    }

    ;(async () => {
      const probe = await fetch(authUrl).catch(() => null)
      if (!probe?.ok || closed) {
        if (!closed) setStatus("unavailable")
        return
      }
      const { createClient } = await import("@ably/pubsub-device")
      if (closed) return
      let first: unknown = await probe.json().catch(() => null)
      const client = createClient({
        authCallback: (_params, done) => {
          if (first) {
            const token = first
            first = null
            return done(null, token as Parameters<typeof done>[1])
          }
          fetch(authUrl)
            .then((response) => {
              if (!response.ok) throw new Error(`Token ${response.status}`)
              return response.json()
            })
            .then(
              (token) => done(null, token),
              (error) => done(error, null),
            )
        },
      })
      close = () => client.close()
      const channel = client.channels.get(chatChannel(tableId))
      channel.subscribe(CHAT_MESSAGE, ({ data }) => {
        const message = take(data)
        if (!message) return
        setMessages((current) => mergeMessages(current, [message]))
        if (!openRef.current && message.userId !== userId)
          setUnread((count) => count + 1)
      })
      const history = await channel.history({ limit: CHAT_HISTORY_LIMIT })
      if (closed) return
      const older = history.items
        .map(({ data }) => take(data))
        .filter((message) => message !== null)
      setMessages((current) => mergeMessages(current, older))
      setStatus("ready")
    })().catch(() => {
      if (!closed) setStatus("unavailable")
    })

    return () => {
      closed = true
      close()
    }
  }, [enabled, slug, tableId, userId])

  return { messages, status, unread, markRead: () => setUnread(0) }
}
