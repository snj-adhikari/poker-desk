import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { cachedJira, jiraCacheScope } from "@/lib/jira/cache"
import { createJiraReadClient, JiraReadError } from "@/lib/jira/client"
import { dealerForRequest, jiraConfig } from "@/lib/jira/request"
import {
  issueUrl,
  jiraSiteOrigin,
  subtasksOf,
  topLevel,
} from "@/lib/jira/issues"
import { loadGrant } from "@/lib/jira/store"

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const parsed = z
    .object({
      slug: z.string().min(1).max(100),
      tableId: z.uuid(),
      kind: z.enum(["sites", "boards", "sprints", "issues", "defaults"]),
      boardName: z.string().max(200).optional(),
      sprintName: z.string().max(200).optional(),
      cloudId: z.uuid().optional(),
      boardId: z.coerce.number().int().positive().safe().optional(),
      sprintId: z.coerce.number().int().positive().safe().optional(),
      source: z.enum(["board", "backlog", "sprint"]).optional(),
    })
    .safeParse(Object.fromEntries(params))
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid Jira request" }, { status: 400 })
  const {
    slug,
    tableId,
    kind,
    cloudId,
    boardId,
    sprintId,
    source,
    boardName,
    sprintName,
  } = parsed.data
  const dealer = await dealerForRequest(request, slug, tableId)
  if (!dealer)
    return NextResponse.json(
      { error: "Only the dealer can access Jira" },
      { status: 403 },
    )
  let config
  try {
    config = jiraConfig()
  } catch {
    return NextResponse.json(
      { error: "Jira is not configured" },
      { status: 503 },
    )
  }
  const grant = await loadGrant(
    dealer.session.session.id,
    tableId,
    config.encryptionKey,
    Date.now(),
  )
  if (!grant || grant.userId !== dealer.session.user.id || grant.slug !== slug)
    return NextResponse.json(
      { error: "Connect Jira to continue" },
      { status: 401 },
    )
  try {
    const client = createJiraReadClient(grant.accessToken)
    const scope = jiraCacheScope(
      dealer.session.user.id,
      dealer.session.session.id,
      tableId,
      grant.accessToken,
    )
    const resources = await cachedJira(scope, "resources", () =>
      client.listAccessibleResources(),
    )
    if (kind === "sites")
      return NextResponse.json(
        resources.map(({ id, name }) => ({ id, name })),
        {
          headers: { "Cache-Control": "no-store" },
        },
      )
    const site = resources.find((item) => item.id === cloudId)
    if (!cloudId || !site)
      return NextResponse.json(
        { error: "Site is not accessible" },
        { status: 403 },
      )
    const boardsOf = () =>
      cachedJira(scope, `boards:${cloudId}`, () => client.listBoards(cloudId))
    const sprintsOf = (id: number) =>
      cachedJira(scope, `sprints:${cloudId}:${id}`, () =>
        client.listBoardSprints(cloudId, id),
      )
    const issuesOf = async (
      id: number,
      from: "board" | "backlog" | "sprint",
      sprint?: number,
    ) => {
      const issues =
        from === "sprint" && sprint
          ? await client.listSprintIssues(cloudId, id, sprint)
          : from === "board"
            ? await client.listBoardIssues(cloudId, id)
            : await client.listBoardBacklog(cloudId, id)
      const origin = jiraSiteOrigin(site.url)
      return topLevel(issues).map((issue) => {
        const { key, fields } = issue
        return {
          key,
          url: issueUrl(origin, key),
          subtasks: subtasksOf(issue, issues).map((sub) => ({
            ...sub,
            url: issueUrl(origin, sub.key),
          })),
          title: fields.summary ?? key,
          status: fields.status?.name ?? null,
          statusCategory: fields.status?.statusCategory?.key ?? null,
          assignee: fields.assignee?.displayName ?? null,
          points:
            ((fields as Record<string, unknown>).story_points as
              number | null) ??
            ((fields as Record<string, unknown>).customfield_10016 as
              number | null) ??
            null,
        }
      })
    }
    const json = (body: unknown) =>
      NextResponse.json(body, { headers: { "Cache-Control": "no-store" } })
    if (kind === "boards") return json(await boardsOf())
    if (kind === "defaults") {
      const same = (a: string, b?: string) =>
        a.trim().toLowerCase() === b?.trim().toLowerCase()
      const boards = await boardsOf()
      const board = boards.find((item) => same(item.name, boardName))
      if (!board)
        return json({
          boards,
          board: null,
          sprints: [],
          sprint: null,
          issues: [],
        })
      const sprints = await sprintsOf(board.id)
      const sprint = sprints.find((item) => same(item.name, sprintName))
      if (!sprint)
        return json({
          boards,
          board: board.id,
          sprints,
          sprint: null,
          issues: [],
        })
      return json({
        boards,
        board: board.id,
        sprints,
        sprint: sprint.id,
        issues: await issuesOf(board.id, "sprint", sprint.id),
      })
    }
    if (!boardId)
      return NextResponse.json({ error: "Choose a board" }, { status: 400 })
    if (kind === "sprints") return json(await sprintsOf(boardId))
    if (!source || (source === "sprint" && !sprintId))
      return NextResponse.json(
        { error: "Choose a ticket list" },
        { status: 400 },
      )
    return json(await issuesOf(boardId, source, sprintId))
  } catch (error) {
    const expired = error instanceof JiraReadError && error.status === 401
    return NextResponse.json(
      {
        error: expired
          ? "Jira connection expired. Connect again."
          : "Could not load Jira data. Check your access and try again.",
      },
      { status: expired ? 401 : 502 },
    )
  }
}
