import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

import { useTableRealtime } from "./useTableRealtime"

const refresh = vi.hoisted(() => vi.fn())
const channelListeners = vi.hoisted(
  () => new Map<string, (change: { resumed: boolean }) => void>(),
)

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }))
vi.mock("@ably/pubsub-device", () => ({
  createClient: () => ({
    close: vi.fn(),
    channels: {
      get: () => ({
        on: (event: string, listener: (change: { resumed: boolean }) => void) =>
          channelListeners.set(event, listener),
        subscribe: vi.fn(),
        presence: {
          subscribe: vi.fn(),
          enter: vi.fn(async () => {}),
          update: vi.fn(async () => {}),
          get: vi.fn(async () => []),
        },
      }),
    },
  }),
}))

afterEach(() => {
  cleanup()
  refresh.mockClear()
  channelListeners.clear()
  vi.unstubAllGlobals()
})

function renderRealtime() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}", { status: 200 })),
  )
  renderHook(() =>
    useTableRealtime({
      enabled: true,
      slug: "room",
      tableId: "table-1",
      name: "Cal",
      seed: "cal",
    }),
  )
}

it("refreshes once the channel attaches so changes published before it are not missed", async () => {
  renderRealtime()
  await waitFor(() => expect(channelListeners.has("attached")).toBe(true))

  channelListeners.get("attached")!({ resumed: false })

  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
})

it("does not refresh when an attachment resumes without losing messages", async () => {
  renderRealtime()
  await waitFor(() => expect(channelListeners.has("attached")).toBe(true))

  channelListeners.get("attached")!({ resumed: true })

  await new Promise((resolve) => setTimeout(resolve, 400))
  expect(refresh).not.toHaveBeenCalled()
})
