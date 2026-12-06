import "server-only"

import { Rest } from "ably"

import { CHANGED, tableChannel } from "@/lib/realtime/channel"

let rest: Rest | undefined

export function ablyRest() {
  const key = process.env.ABLY_API_KEY
  if (!key) return null
  rest ??= new Rest({ key })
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
