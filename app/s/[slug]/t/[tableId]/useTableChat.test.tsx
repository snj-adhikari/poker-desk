import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

import type { ChatMessage } from "@/lib/chat/message"
import { useTableChat } from "./useTableChat"

const live = vi.hoisted(() => ({
  listener: undefined as ((m: { data: unknown }) => void) | undefined,
  history: [] as { data: unknown }[],
  channel: "",
}))

vi.mock("@ably/pubsub-device", () => ({
  createClient: () => ({
    close: vi.fn(),
    channels: {
      get: (name: string) => ({
        ...((live.channel = name), {}),
        subscribe: (_event: string, fn: (m: { data: unknown }) => void) =>
          (live.listener = fn),
        history: vi.fn(async () => ({ items: live.history })),
      }),
    },
  }),
}))

afterEach(() => {
  cleanup()
  live.listener = undefined
  live.history = []
  vi.unstubAllGlobals()
})

const msg = (id: string, at: number, userId = "u2"): ChatMessage => ({
  id,
  kind: "user",
  userId,
  name: "Raj",
  body: id,
  at,
})

function setup(open: boolean) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ keyName: "k", nonce: "n" })),
  )
  return renderHook(
    ({ open }) =>
      useTableChat({
        enabled: true,
        slug: "room",
        tableId: "table-1",
        userId: "me",
        open,
      }),
    { initialProps: { open } },
  )
}

it("loads history oldest first on the table's own chat channel without counting it as unread", async () => {
  live.history = [
    { data: msg("b", 20) },
    { data: msg("a", 10) },
    { data: { junk: true } },
  ]
  const { result } = setup(false)
  await waitFor(() => expect(result.current.status).toBe("ready"))
  expect(live.channel).toBe("chat:table-1")
  expect(result.current.messages.map((m) => m.id)).toEqual(["a", "b"])
  expect(result.current.unread).toBe(0)
})

it("dedupes live messages, counts others' while collapsed and resets on read", async () => {
  live.history = [{ data: msg("a", 10) }]
  const { result, rerender } = setup(false)
  await waitFor(() => expect(result.current.status).toBe("ready"))
  act(() => {
    live.listener?.({ data: msg("a", 10) })
    live.listener?.({ data: msg("c", 30) })
    live.listener?.({ data: msg("c", 30) })
    live.listener?.({ data: msg("mine", 40, "me") })
  })
  expect(result.current.messages.map((m) => m.id)).toEqual(["a", "c", "mine"])
  expect(result.current.unread).toBe(1)
  act(() => result.current.markRead())
  expect(result.current.unread).toBe(0)
  rerender({ open: true })
  act(() => live.listener?.({ data: msg("d", 50) }))
  expect(result.current.unread).toBe(0)
})

it("reports unavailable when realtime is not configured", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("no", { status: 503 })),
  )
  const { result } = renderHook(() =>
    useTableChat({
      enabled: true,
      slug: "room",
      tableId: "table-1",
      userId: "me",
      open: false,
    }),
  )
  await waitFor(() => expect(result.current.status).toBe("unavailable"))
})
