export const CHANGED = "changed"
export const AWAY_AFTER_MS = 60_000

export const tableChannel = (tableId: string) => `table:${tableId}`

export const CHAT_MESSAGE = "message"
export const CHAT_HISTORY_LIMIT = 50

export const chatChannel = (tableId: string) => `chat:${tableId}`

export const tableCapability = (tableId: string) =>
  JSON.stringify({
    [tableChannel(tableId)]: ["subscribe", "presence"],
    [chatChannel(tableId)]: ["subscribe", "history"],
  })

export type PresenceData = { name: string; seed: string; away: boolean }

export function awayTimer(
  onAway: (away: boolean) => void,
  delay = AWAY_AFTER_MS,
) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let away = false
  const set = (next: boolean) => {
    if (next !== away) onAway((away = next))
  }
  return {
    hidden() {
      clearTimeout(timer)
      timer = setTimeout(() => set(true), delay)
    },
    visible() {
      clearTimeout(timer)
      set(false)
    },
    stop() {
      clearTimeout(timer)
    },
  }
}

export type Present = PresenceData & { userId: string }

export function presentMembers(
  entries: { clientId: string; data?: PresenceData }[],
): Present[] {
  const byUser = new Map<string, Present>()
  for (const { clientId, data } of entries) {
    if (!data) continue
    const seen = byUser.get(clientId)
    byUser.set(clientId, {
      ...data,
      userId: clientId,
      away: data.away && (seen?.away ?? true),
    })
  }
  return [...byUser.values()]
}
