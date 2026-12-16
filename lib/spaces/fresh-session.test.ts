import { beforeEach, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const mocks = vi.hoisted(() => ({ cached: vi.fn(), fresh: vi.fn() }))
vi.mock("@/lib/session", () => ({
  requireUser: mocks.cached,
  requireFreshUser: mocks.fresh,
}))
vi.mock("@/lib/db/client", () => ({ db: {} }))
vi.mock("@/lib/spaces/queries", () => ({ getSpaceBySlug: async () => null }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), refresh: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))

import { createInvite, revokeInvite } from "@/lib/invites/actions"
import {
  removeMember,
  renameSpace,
  renameTable,
  setMemberRole,
} from "./actions"

beforeEach(() => {
  mocks.cached.mockReset()
  mocks.fresh.mockReset().mockResolvedValue({ id: "me" })
})

it.each([
  ["setMemberRole", () => setMemberRole("room", "u", "admin")],
  ["removeMember", () => removeMember("room", "u")],
  ["renameSpace", () => renameSpace("room", {}, new FormData())],
  ["renameTable", () => renameTable("room", "table", {}, new FormData())],
  ["createInvite", () => createInvite("room", {}, new FormData())],
  ["revokeInvite", () => revokeInvite("room", "invite")],
])("%s checks a fresh database session", async (_name, run) => {
  await run().catch(() => undefined)
  expect(mocks.fresh).toHaveBeenCalledTimes(1)
  expect(mocks.cached).not.toHaveBeenCalled()
})
