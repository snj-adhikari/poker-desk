import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

import { useTableRealtime } from "./useTableRealtime"

const refresh = vi.hoisted(() => vi.fn())
const clientOptions = vi.hoisted(() => [] as Record<string, unknown>[])
const channelListeners = vi.hoisted(
  () => new Map<string, (change: { resumed: boolean }) => void>(),
)

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }))
vi.mock("@ably/pubsub-device", () => ({
  createClient: (options: Record<string, unknown>) => ({
    ...(clientOptions.push(options), {}),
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
  clientOptions.length = 0
  vi.unstubAllGlobals()
})

const tokenFetch = vi.fn()

function renderRealtime() {
  tokenFetch.mockReset()
  tokenFetch.mockImplementation(async () =>
    Response.json({ keyName: "k", nonce: "n" }),
  )
  vi.stubGlobal("fetch", tokenFetch)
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

it("reuses the probe's token request so connecting asks the token route once", async () => {
  renderRealtime()
  await waitFor(() => expect(clientOptions).toHaveLength(1))
  const { authUrl, authCallback } = clientOptions[0] as {
    authUrl?: string
    authCallback: (
      params: unknown,
      done: (error: unknown, token?: unknown) => void,
    ) => void
  }
  expect(authUrl).toBeUndefined()
  expect(tokenFetch).toHaveBeenCalledTimes(1)

  const first = await new Promise((resolve) =>
    authCallback({}, (_error, token) => resolve(token)),
  )
  expect(first).toEqual({ keyName: "k", nonce: "n" })
  expect(tokenFetch).toHaveBeenCalledTimes(1)

  await new Promise((resolve) => authCallback({}, () => resolve(null)))
  expect(tokenFetch).toHaveBeenCalledTimes(2)
})
