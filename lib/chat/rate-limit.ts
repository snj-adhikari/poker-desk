export const CHAT_INTERVAL_MS = 1000
const PRUNE_AT = 1000

export function createRateLimiter(
  intervalMs = CHAT_INTERVAL_MS,
  now: () => number = () => Date.now(),
) {
  const last = new Map<string, number>()
  return {
    allow(key: string) {
      const time = now()
      const previous = last.get(key)
      if (previous !== undefined && time - previous < intervalMs) return false
      if (last.size >= PRUNE_AT)
        for (const [k, at] of last) if (time - at >= intervalMs) last.delete(k)
      last.set(key, time)
      return true
    },
  }
}

// ponytail: per-instance memory, move to a shared store if serverless fan-out lets bursts through
export const chatLimiter = createRateLimiter()
