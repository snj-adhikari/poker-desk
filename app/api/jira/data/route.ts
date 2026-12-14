import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { createJiraReadClient, JiraReadError } from "@/lib/jira/client"
import { dealerForRequest, jiraConfig } from "@/lib/jira/request"
import {
  descriptionPreview,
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
      kind: z.enum(["sites", "boards", "sprints", "issues"]),
      cloudId: z.uuid().optional(),
      boardId: z.coerce.number().int().positive().safe().optional(),
      sprintId: z.coerce.number().int().positive().safe().optional(),
      source: z.enum(["board", "backlog", "sprint"]).optional(),
    })
    .safeParse(Object.fromEntries(params))
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid Jira request" }, { status: 400 })
  const { slug, tableId, kind, cloudId, boardId, sprintId, source } =
    parsed.data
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
    const resources = await client.listAccessibleResources()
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
    if (kind === "boards")
      return NextResponse.json(await client.listBoards(cloudId), {
        headers: { "Cache-Control": "no-store" },
      })
    if (!boardId)
      return NextResponse.json({ error: "Choose a board" }, { status: 400 })
    if (kind === "sprints")
      return NextResponse.json(
        await client.listBoardSprints(cloudId, boardId),
        { headers: { "Cache-Control": "no-store" } },
      )
    if (!source || (source === "sprint" && !sprintId))
      return NextResponse.json(
        { error: "Choose a ticket list" },
        { status: 400 },
      )
    const issues =
      source === "sprint" && sprintId
        ? await client.listSprintIssues(cloudId, boardId, sprintId)
        : source === "board"
          ? await client.listBoardIssues(cloudId, boardId)
          : await client.listBoardBacklog(cloudId, boardId)
    const origin = jiraSiteOrigin(site.url)
    return NextResponse.json(
      topLevel(issues).map((issue) => {
        const { key, fields } = issue
        return {
          key,
          url: issueUrl(origin, key),
          preview: descriptionPreview(fields.description),
          subtasks: subtasksOf(issue, issues).map((sub) => ({
            ...sub,
            url: issueUrl(origin, sub.key),
          })),
          title: fields.summary ?? key,
          status: fields.status?.name ?? null,
          assignee: fields.assignee?.displayName ?? null,
          points:
            ((fields as Record<string, unknown>).story_points as
              number | null) ??
            ((fields as Record<string, unknown>).customfield_10016 as
              number | null) ??
            null,
        }
      }),
      { headers: { "Cache-Control": "no-store" } },
    )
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
