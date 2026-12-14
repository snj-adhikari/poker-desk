import { DEALER_NAME, MAX_LENGTH, type ChatMessage } from "./message"

export type BotEvent =
  | { type: "roundStarted"; ticket?: string }
  | { type: "revealed"; max?: string; min?: string }
  | { type: "votesCleared" }
  | { type: "argueStarted" }
  | { type: "agreed"; estimate: string; unit: string }
  | { type: "chipsWon"; winner: string; chips: number }
  | { type: "penaltyVote"; outcome: "passed" | "failed"; target?: string }

const short = (text: string, max = 60) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text

export function formatBotEvent(event: BotEvent): string {
  switch (event.type) {
    case "roundStarted":
      return event.ticket
        ? `New round started on "${short(event.ticket)}".`
        : "New round started."
    case "revealed":
      return event.max !== undefined && event.min !== undefined
        ? `Cards revealed. Max ${event.max}, min ${event.min}.`
        : "Cards revealed."
    case "votesCleared":
      return "Votes cleared."
    case "argueStarted":
      return "Argue started. Outliers, make your case."
    case "agreed":
      return `Round agreed at ${event.estimate} ${event.unit}.`
    case "chipsWon":
      return `${short(event.winner, 40)} wins ${event.chips} ${event.chips === 1 ? "chip" : "chips"}.`
    case "penaltyVote":
      return `Penalty vote ${event.outcome}${event.target ? ` for ${short(event.target, 40)}` : ""}.`
  }
}

export function botMessage(
  event: BotEvent,
  at = Date.now(),
  id: string = crypto.randomUUID(),
): ChatMessage {
  return {
    id,
    kind: "bot",
    name: DEALER_NAME,
    body: formatBotEvent(event).slice(0, MAX_LENGTH),
    at,
  }
}
