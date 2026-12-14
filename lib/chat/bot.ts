import "server-only"

import { publishChat } from "@/lib/realtime/server"
import { botMessage, type BotEvent } from "./format"

export type { BotEvent }

/**
 * Posts a Dealer line into one table's chat. Never throws: a chat failure must not fail a game action.
 * Chip events plug in with `{ type: "chipsWon", winner, chips }` or `{ type: "penaltyVote", outcome }`.
 */
export async function publishBotMessage(tableId: string, event: BotEvent) {
  await publishChat(tableId, botMessage(event))
}
