import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
import { createJiraReadClient, JiraReadError } from "./client"

const cloudId = "1324a887-45db-1bf4-1e99-ef0ff456d421"
const token = "fake-token-for-tests"
const issue = (key: string) => ({
  id: key,
  key,
  fields: { summary: key, description: "details" },
})
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

afterEach(() => vi.unstubAllGlobals())

describe("Jira read client", () => {
  it("retrieves a board's issues in Jira order", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        json({ isLast: true, issues: [issue("A-1"), issue("A-2")] }),
      )
    vi.stubGlobal("fetch", fetch)
    expect(
      (await createJiraReadClient(token).listBoardIssues(cloudId, 1)).map(
        (item) => item.key,
      ),
    ).toEqual(["A-1", "A-2"])
    expect(String(fetch.mock.calls[0][0])).toContain(
      "/rest/software/1.0/board/1/issue",
    )
  })

  it("lists accessible resources using only the Atlassian API and a bearer token", async () => {
    const resource = {
      id: cloudId,
      name: "Site",
      url: "https://example.atlassian.net",
      scopes: ["read:project:jira"],
    }
    const fetch = vi.fn().mockResolvedValue(json([resource]))
    vi.stubGlobal("fetch", fetch)
    expect(await createJiraReadClient(token).listAccessibleResources()).toEqual(
      [resource],
    )
    expect(fetch).toHaveBeenCalledWith(
      "https://api.atlassian.com/oauth/token/accessible-resources",
      expect.objectContaining({
        method: "GET",
        redirect: "error",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      }),
    )
  })

  it("bounds Jira requests with a timeout", async () => {
    const fetch = vi.fn().mockResolvedValue(json([]))
    vi.stubGlobal("fetch", fetch)
    await createJiraReadClient(token).listAccessibleResources()
    expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal)
  })

  it("paginates boards and sprints by returned count, preserving order", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        json({
          startAt: 0,
          isLast: false,
          values: [{ id: 1, name: "One", type: "scrum" }],
        }),
      )
      .mockResolvedValueOnce(
        json({
          startAt: 1,
          isLast: true,
          values: [{ id: 2, name: "Two", type: "kanban" }],
        }),
      )
      .mockResolvedValueOnce(
        json({
          startAt: 0,
          isLast: true,
          values: [{ id: 3, name: "Sprint", state: "active" }],
        }),
      )
    vi.stubGlobal("fetch", fetch)
    const client = createJiraReadClient(token)
    expect((await client.listBoards(cloudId)).map((b) => b.id)).toEqual([1, 2])
    expect((await client.listBoardSprints(cloudId, 1))[0].id).toBe(3)
    expect(String(fetch.mock.calls[1][0])).toContain("startAt=1")
    expect(String(fetch.mock.calls[2][0])).toContain(
      `/ex/jira/${cloudId}/rest/agile/1.0/board/1/sprint`,
    )
  })

  it("uses enhanced token pagination for ranked board sprint issues and backlog", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        json({
          isLast: false,
          nextPageToken: "next/+?",
          issues: [issue("A-1")],
        }),
      )
      .mockResolvedValueOnce(json({ isLast: true, issues: [issue("A-2")] }))
      .mockResolvedValueOnce(json({ isLast: true, issues: [issue("A-3")] }))
    vi.stubGlobal("fetch", fetch)
    const client = createJiraReadClient(token)
    expect(
      (await client.listSprintIssues(cloudId, 1, 2)).map((i) => i.key),
    ).toEqual(["A-1", "A-2"])
    expect(
      (await client.listBoardBacklog(cloudId, 1))[0].fields.description,
    ).toBe("details")
    const second = new URL(String(fetch.mock.calls[1][0]))
    expect(second.pathname).toBe(
      `/ex/jira/${cloudId}/rest/software/1.0/board/1/sprint/2/issue`,
    )
    expect(second.searchParams.get("nextPageToken")).toBe("next/+?")
    expect(String(fetch.mock.calls[2][0])).toContain(
      "/rest/software/1.0/board/1/backlog",
    )
    expect(second.searchParams.has("fields")).toBe(false)
  })

  it.each([401, 403, 429, 500, 302])(
    "returns a sanitized explicit HTTP error for %s",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(json({ message: token }, status)),
      )
      const error = await createJiraReadClient(token)
        .listBoards(cloudId)
        .catch((e) => e)
      expect(error).toBeInstanceOf(JiraReadError)
      expect(error).toMatchObject({ code: "http", status })
      expect(JSON.stringify(error) + error.message).not.toContain(token)
    },
  )

  it("sanitizes network failures, including rejected redirects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(token)))
    const error = await createJiraReadClient(token)
      .listAccessibleResources()
      .catch((e) => e)
    expect(error).toMatchObject({ code: "network" })
    expect(error.message).not.toContain(token)
  })

  it.each([
    { startAt: 0, isLast: false, values: [] },
    { startAt: 99, isLast: true, values: [] },
    {
      startAt: 0,
      isLast: true,
      values: [{ id: "wrong", name: "A", type: "scrum" }],
    },
  ])("rejects malformed or non-progressing offset pages", async (page) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(page)))
    await expect(
      createJiraReadClient(token).listBoards(cloudId),
    ).rejects.toMatchObject({ code: "invalid_response" })
  })

  it("rejects invalid JSON and token pagination cycles", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response("not json"))
      .mockResolvedValueOnce(
        json({ isLast: false, nextPageToken: "same", issues: [] }),
      )
      .mockResolvedValueOnce(
        json({ isLast: false, nextPageToken: "same", issues: [] }),
      )
    vi.stubGlobal("fetch", fetch)
    const client = createJiraReadClient(token)
    await expect(client.listAccessibleResources()).rejects.toMatchObject({
      code: "invalid_response",
    })
    await expect(client.listBoardBacklog(cloudId, 1)).rejects.toMatchObject({
      code: "invalid_response",
    })
  })

  it("rejects untrusted IDs and invalid credentials before making any request", async () => {
    const fetch = vi.fn()
    vi.stubGlobal("fetch", fetch)
    expect(() => createJiraReadClient("bad\r\ntoken")).toThrow(JiraReadError)
    const client = createJiraReadClient(token)
    await expect(client.listBoards("../../evil.example")).rejects.toMatchObject(
      { code: "invalid_input" },
    )
    await expect(client.listSprintIssues(cloudId, 1, -1)).rejects.toMatchObject(
      { code: "invalid_input" },
    )
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe("pagination errors", () => {
  it("fails rather than returning a partial list when a later page fails", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        json({
          isLast: false,
          nextPageToken: "page-2",
          issues: [issue("A-1")],
        }),
      )
      .mockResolvedValueOnce(json({}, 403))
    vi.stubGlobal("fetch", fetch)
    await expect(
      createJiraReadClient(token).listBoardBacklog(cloudId, 1),
    ).rejects.toMatchObject({ code: "http", status: 403 })
  })

  it.each([
    { isLast: false, issues: [] },
    { isLast: true, nextPageToken: "unexpected", issues: [] },
    { isLast: true, issues: [{ key: "A-1", fields: {} }] },
  ])("rejects malformed issue pages", async (page) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(page)))
    await expect(
      createJiraReadClient(token).listBoardBacklog(cloudId, 1),
    ).rejects.toMatchObject({ code: "invalid_response" })
  })

  it("accepts a null final token without isLast", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          json({ nextPageToken: null, issues: [issue("A-1")] }),
        ),
    )
    expect(
      (await createJiraReadClient(token).listBoardBacklog(cloudId, 1)).map(
        (i) => i.key,
      ),
    ).toEqual(["A-1"])
  })
})

// The Jira Software OpenAPI describes optional totals and omitted final tokens.
describe("Atlassian OpenAPI response contracts", () => {
  it("accepts a final enhanced issue page with no token or isLast and no summary", async () => {
    const result = {
      id: "10002",
      key: "ED-1",
      fields: { description: "Main order flow broken" },
    }
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(json({ issues: [result] })),
    )
    expect(
      await createJiraReadClient(token).listBoardBacklog(cloudId, 1),
    ).toEqual([result])
  })

  it("continues offset pagination without optional total or isLast until an empty page", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        json({ startAt: 0, values: [{ id: 1, name: "One", type: "scrum" }] }),
      )
      .mockResolvedValueOnce(json({ startAt: 1, values: [] }))
    vi.stubGlobal("fetch", fetch)
    expect(
      (await createJiraReadClient(token).listBoards(cloudId)).map(
        (board) => board.id,
      ),
    ).toEqual([1])
    expect(
      new URL(String(fetch.mock.calls[1][0])).searchParams.get("startAt"),
    ).toBe("1")
  })

  it("allows an empty offset page when the optional total changed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(json({ startAt: 0, total: 4, values: [] })),
    )
    expect(await createJiraReadClient(token).listBoards(cloudId)).toEqual([])
  })

  it("keeps only the selected fields from the default navigable issue response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        json({
          isLast: true,
          issues: [
            {
              ...issue("A-1"),
              fields: {
                ...issue("A-1").fields,
                secretCustomField: "private",
              },
            },
          ],
        }),
      ),
    )
    const [result] = await createJiraReadClient(token).listBoardBacklog(
      cloudId,
      1,
    )
    expect(result.fields).toEqual({ summary: "A-1", description: "details" })
  })
})

describe("optional Jira issue subfields", () => {
  it("retains partial user and status objects without a display name", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        json({
          isLast: true,
          issues: [
            {
              id: "1",
              key: "A-1",
              fields: {
                assignee: { accountId: "user" },
                status: { id: "3" },
              },
            },
          ],
        }),
      ),
    )
    const [result] = await createJiraReadClient(token).listBoardBacklog(
      cloudId,
      1,
    )
    expect(result.fields.assignee).toEqual({ accountId: "user" })
    expect(result.fields.status).toEqual({ id: "3" })
  })

  it("keeps issue type, parent and subtasks", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        json({
          isLast: true,
          issues: [
            {
              ...issue("A-1"),
              fields: {
                summary: "A-1",
                issuetype: { name: "Story", subtask: false, id: "1" },
                parent: { key: "A-0", id: "9" },
                subtasks: [{ key: "A-2", id: "2", fields: { summary: "Sub" } }],
              },
            },
          ],
        }),
      ),
    )
    const [result] = await createJiraReadClient(token).listBoardIssues(
      cloudId,
      1,
    )
    expect(result.fields.issuetype?.subtask).toBe(false)
    expect(result.fields.parent?.key).toBe("A-0")
    expect(result.fields.subtasks).toEqual([
      { key: "A-2", fields: { summary: "Sub" } },
    ])
  })
})
