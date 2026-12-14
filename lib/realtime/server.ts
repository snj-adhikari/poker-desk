import "server-only"

import { createHttpClient, type PubSubHttpClient } from "@ably/pubsub-server"

import type { ChatMessage } from "@/lib/chat/message"
import {
  CHANGED,
  CHAT_MESSAGE,
  chatChannel,
  tableChannel,
} from "@/lib/realtime/channel"

let rest: PubSubHttpClient | undefined

export function ablyRest() {
  const key = process.env.ABLY_API_KEY
  if (!key) return null
  rest ??= createHttpClient({ key })
  return rest
}

export async function publishChanged(tableId: string) {
  const client = ablyRest()
  if (!client) return
  try {
    await client.channels.get(tableChannel(tableId)).publish(CHANGED, null)
  } catch (error) {
    console.error("Ably publish failed", error)
  }
}

export async function publishChat(tableId: string, message: ChatMessage) {
  const client = ablyRest()
  if (!client) return false
  try {
    await client.channels
      .get(chatChannel(tableId))
      .publish(CHAT_MESSAGE, message)
    return true
  } catch (error) {
    console.error("Ably chat publish failed", error)
    return false
  }
}
