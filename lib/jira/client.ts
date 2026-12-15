import "server-only"

import { z } from "zod"

const API = "https://api.atlassian.com"
const PAGE_SIZE = 50
const MAX_PAGES = 1000
const cloudIdSchema = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
const idSchema = z.number().int().positive().safe()
const resourceSchema = z.object({
  id: cloudIdSchema,
  name: z.string(),
  url: z.string(),
  scopes: z.array(z.string()),
  avatarUrl: z.string().optional(),
})
const boardSchema = z.object({
  id: idSchema,
  name: z.string(),
  type: z.string(),
})
const sprintSchema = z.object({
  id: idSchema,
  name: z.string(),
  state: z.string(),
  goal: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
})
const namedSchema = z.object({ name: z.string().optional() }).passthrough()
const statusSchema = z
  .object({
    name: z.string().optional(),
    statusCategory: z
      .object({ key: z.string().optional() })
      .passthrough()
      .nullable()
      .optional(),
  })
  .passthrough()
const issuetypeSchema = z
  .object({
    name: z.string().optional(),
    subtask: z.boolean().optional(),
    hierarchyLevel: z.number().optional(),
  })
  .passthrough()
const subtaskSchema = z.object({
  key: z.string(),
  fields: z
    .object({
      summary: z.string().optional(),
      status: statusSchema.nullable().optional(),
      issuetype: namedSchema.nullable().optional(),
      assignee: z
        .object({ displayName: z.string().optional() })
        .passthrough()
        .nullable()
        .optional(),
    })
    .optional(),
})
const issueSchema = z.object({
  id: z.string(),
  key: z.string(),
  fields: z.object({
    summary: z.string().optional(),
    description: z.unknown().optional(),
    status: statusSchema.nullable().optional(),
    issuetype: issuetypeSchema.nullable().optional(),
    parent: z.object({ key: z.string() }).passthrough().nullable().optional(),
    subtasks: z.array(subtaskSchema).optional(),
    priority: namedSchema.nullable().optional(),
    assignee: z
      .object({ displayName: z.string().optional() })
      .passthrough()
      .nullable()
      .optional(),
    story_points: z.number().nullable().optional(),
    customfield_10016: z.number().nullable().optional(),
  }),
})

export type JiraResource = z.infer<typeof resourceSchema>
export type JiraBoard = z.infer<typeof boardSchema>
export type JiraSprint = z.infer<typeof sprintSchema>
export type JiraIssue = z.infer<typeof issueSchema>
export type JiraReadErrorCode =
  "invalid_input" | "network" | "http" | "invalid_response"

export class JiraReadError extends Error {
  constructor(
    public readonly code: JiraReadErrorCode,
    public readonly status?: number,
  ) {
    super(
      code === "http"
        ? `Jira request failed with HTTP ${status}`
        : `Jira request failed: ${code}`,
    )
    this.name = "JiraReadError"
  }
}

function invalidResponse(): never {
  throw new JiraReadError("invalid_response")
}

function requireId(value: number): void {
  if (!idSchema.safeParse(value).success)
    throw new JiraReadError("invalid_input")
}

function sitePath(cloudId: string): string {
  if (!cloudIdSchema.safeParse(cloudId).success)
    throw new JiraReadError("invalid_input")
  return `/ex/jira/${cloudId}`
}

export function createJiraReadClient(accessToken: string) {
  if (
    typeof accessToken !== "string" ||
    !/^[A-Za-z0-9._~+\/-]+={0,}$/.test(accessToken)
  ) {
    throw new JiraReadError("invalid_input")
  }

  async function get(path: string, params?: URLSearchParams): Promise<unknown> {
    const url = `${API}${path}${params ? `?${params}` : ""}`
    let response: Response
    try {
      response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      })
    } catch {
      throw new JiraReadError("network")
    }
    if (!response.ok) throw new JiraReadError("http", response.status)
    try {
      return await response.json()
    } catch {
      return invalidResponse()
    }
  }

  async function offsetPages<T>(
    path: string,
    item: z.ZodType<T>,
  ): Promise<T[]> {
    const schema = z.object({
      startAt: z.number().int().nonnegative().safe(),
      isLast: z.boolean().optional(),
      total: z.number().int().nonnegative().safe().optional(),
      values: z.array(item),
    })
    const results: T[] = []
    let startAt = 0
    for (let page = 0; page < MAX_PAGES; page++) {
      const params = new URLSearchParams({
        startAt: String(startAt),
        maxResults: String(PAGE_SIZE),
      })
      const parsed = schema.safeParse(await get(path, params))
      if (!parsed.success) return invalidResponse()
      const data = parsed.data
      if (data.startAt !== startAt) return invalidResponse()
      results.push(...data.values)
      const next = startAt + data.values.length
      if (
        data.isLast === true ||
        (data.isLast === undefined &&
          data.total !== undefined &&
          next >= data.total)
      )
        return results
      if (data.values.length === 0) {
        if (data.isLast === false) return invalidResponse()
        return results
      }
      if (!Number.isSafeInteger(next)) return invalidResponse()
      startAt = next
    }
    return invalidResponse()
  }

  async function issuePages(path: string): Promise<JiraIssue[]> {
    const schema = z.object({
      isLast: z.boolean().optional(),
      nextPageToken: z.string().min(1).nullable().optional(),
      issues: z.array(issueSchema),
    })
    const results: JiraIssue[] = []
    const seen = new Set<string>()
    let nextPageToken: string | undefined
    for (let page = 0; page < MAX_PAGES; page++) {
      const params = new URLSearchParams({
        maxResults: String(PAGE_SIZE),
      })
      if (nextPageToken) params.set("nextPageToken", nextPageToken)
      const parsed = schema.safeParse(await get(path, params))
      if (!parsed.success) return invalidResponse()
      const data = parsed.data
      results.push(...data.issues)
      if (data.isLast === true && data.nextPageToken) return invalidResponse()
      if (!data.nextPageToken) {
        if (data.isLast === false) return invalidResponse()
        return results
      }
      if (seen.has(data.nextPageToken)) return invalidResponse()
      seen.add(data.nextPageToken)
      nextPageToken = data.nextPageToken
    }
    return invalidResponse()
  }

  return {
    async listAccessibleResources(): Promise<JiraResource[]> {
      const parsed = z
        .array(resourceSchema)
        .safeParse(await get("/oauth/token/accessible-resources"))
      if (!parsed.success) return invalidResponse()
      return parsed.data
    },
    async listBoards(cloudId: string): Promise<JiraBoard[]> {
      return offsetPages(
        `${sitePath(cloudId)}/rest/agile/1.0/board`,
        boardSchema,
      )
    },
    async listBoardSprints(
      cloudId: string,
      boardId: number,
    ): Promise<JiraSprint[]> {
      requireId(boardId)
      return offsetPages(
        `${sitePath(cloudId)}/rest/agile/1.0/board/${boardId}/sprint`,
        sprintSchema,
      )
    },
    async listSprintIssues(
      cloudId: string,
      boardId: number,
      sprintId: number,
    ): Promise<JiraIssue[]> {
      requireId(boardId)
      requireId(sprintId)
      return issuePages(
        `${sitePath(cloudId)}/rest/software/1.0/board/${boardId}/sprint/${sprintId}/issue`,
      )
    },
    async listBoardBacklog(
      cloudId: string,
      boardId: number,
    ): Promise<JiraIssue[]> {
      requireId(boardId)
      return issuePages(
        `${sitePath(cloudId)}/rest/software/1.0/board/${boardId}/backlog`,
      )
    },
    async listBoardIssues(
      cloudId: string,
      boardId: number,
    ): Promise<JiraIssue[]> {
      requireId(boardId)
      return issuePages(
        `${sitePath(cloudId)}/rest/software/1.0/board/${boardId}/issue`,
      )
    },
  }
}
