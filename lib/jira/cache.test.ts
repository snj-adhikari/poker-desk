import { beforeEach, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
import { cachedJira, clearJiraCache, jiraCacheScope } from "./cache"

beforeEach(clearJiraCache)

it("serves a repeat read from the cache until the TTL passes", async () => {
  const load = vi.fn(async () => ["a"])
  const scope = jiraCacheScope("u", "s", "t", "token")
  await cachedJira(scope, "boards", load, 1000)
  await cachedJira(scope, "boards", load, 30_000)
  expect(load).toHaveBeenCalledTimes(1)
  await cachedJira(scope, "boards", load, 62_000)
  expect(load).toHaveBeenCalledTimes(2)
})

it("shares one in-flight request between concurrent callers", async () => {
  const load = vi.fn(async () => 1)
  const scope = jiraCacheScope("u", "s", "t", "token")
  await Promise.all([
    cachedJira(scope, "k", load),
    cachedJira(scope, "k", load),
  ])
  expect(load).toHaveBeenCalledTimes(1)
})

it("never shares entries between users, sessions, tables or tokens", async () => {
  const load = vi.fn(async () => 1)
  const scopes = [
    jiraCacheScope("u1", "s", "t", "token"),
    jiraCacheScope("u2", "s", "t", "token"),
    jiraCacheScope("u1", "s2", "t", "token"),
    jiraCacheScope("u1", "s", "t2", "token"),
    jiraCacheScope("u1", "s", "t", "other"),
  ]
  for (const scope of scopes) await cachedJira(scope, "k", load)
  expect(load).toHaveBeenCalledTimes(scopes.length)
})

it("does not cache failures", async () => {
  const scope = jiraCacheScope("u", "s", "t", "token")
  const load = vi
    .fn()
    .mockRejectedValueOnce(new Error("boom"))
    .mockResolvedValueOnce("ok")
  await expect(cachedJira(scope, "k", load)).rejects.toThrow("boom")
  await expect(cachedJira(scope, "k", load)).resolves.toBe("ok")
})
