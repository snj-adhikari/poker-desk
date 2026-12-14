import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  AWAY_AFTER_MS,
  chatChannel,
  awayTimer,
  presentMembers,
  tableCapability,
  tableChannel,
} from "./channel"

describe("table channel", () => {
  it("limits the token to that table's channels and never lets clients publish chat", () => {
    expect(tableChannel("t1")).toBe("table:t1")
    expect(chatChannel("t1")).toBe("chat:t1")
    expect(JSON.parse(tableCapability("t1"))).toEqual({
      "table:t1": ["subscribe", "presence"],
      "chat:t1": ["subscribe", "history"],
    })
  })
})

describe("awayTimer", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it("marks away after the tab is hidden for the full delay", () => {
    const onAway = vi.fn()
    const t = awayTimer(onAway)
    t.hidden()
    vi.advanceTimersByTime(AWAY_AFTER_MS - 1)
    expect(onAway).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onAway).toHaveBeenCalledExactlyOnceWith(true)
    t.visible()
    expect(onAway).toHaveBeenLastCalledWith(false)
  })

  it("stays active when the tab returns before the delay", () => {
    const onAway = vi.fn()
    const t = awayTimer(onAway)
    t.hidden()
    vi.advanceTimersByTime(AWAY_AFTER_MS / 2)
    t.visible()
    vi.advanceTimersByTime(AWAY_AFTER_MS)
    expect(onAway).not.toHaveBeenCalled()
  })

  it("cancels the pending timer on stop", () => {
    const onAway = vi.fn()
    const t = awayTimer(onAway)
    t.hidden()
    t.stop()
    vi.advanceTimersByTime(AWAY_AFTER_MS)
    expect(onAway).not.toHaveBeenCalled()
  })
})

describe("presentMembers", () => {
  const data = (away: boolean) => ({ name: "Ana", seed: "s", away })

  it("is away only when every connection of the user is away", () => {
    expect(
      presentMembers([
        { clientId: "u1", data: data(true) },
        { clientId: "u1", data: data(false) },
        { clientId: "u2", data: data(true) },
        { clientId: "u3" },
      ]),
    ).toEqual([
      { userId: "u1", ...data(false) },
      { userId: "u2", ...data(true) },
    ])
  })
})
