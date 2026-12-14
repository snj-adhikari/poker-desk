import { expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const publishChat = vi.hoisted(() => vi.fn(async () => true))
vi.mock("@/lib/realtime/server", () => ({ publishChat }))

import { publishBotMessage } from "./bot"

it("publishes the formatted Dealer line to that table only", async () => {
  await publishBotMessage("table-1", {
    type: "revealed",
    max: "8",
    min: "2",
  })
  expect(publishChat).toHaveBeenCalledExactlyOnceWith(
    "table-1",
    expect.objectContaining({
      kind: "bot",
      name: "Dealer",
      body: "Cards revealed. Max 8, min 2.",
    }),
  )
})
