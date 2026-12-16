import { NextRequest, NextResponse } from "next/server"
import { eq, sql } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/lib/db/client"
import { pokerTable, ticket } from "@/lib/db/schema"
import { createJiraReadClient } from "@/lib/jira/client"
import { dealerForRequest, jiraConfig } from "@/lib/jira/request"
import { jiraSiteOrigin, topLevel } from "@/lib/jira/issues"
import { loadGrant } from "@/lib/jira/store"
import { publishChanged } from "@/lib/realtime/server"
import { ticketSchema } from "@/lib/tables/schemas"
import { refundRemovedTickets } from "@/lib/tables/refund"
import { unfinalisedTickets } from "@/lib/tables/unfinalised"

export async function POST(request: NextRequest) {
  let config
  try {
    config = jiraConfig()
  } catch {
    return NextResponse.json(
      { error: "Jira is not configured" },
      { status: 503 },
    )
  }
  if (request.headers.get("origin") !== new URL(config.redirectUri).origin)
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 })
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid Jira request" }, { status: 400 })
  }
  const parsed = z
    .object({
      slug: z.string().min(1).max(100),
      tableId: z.uuid(),
      cloudId: z.uuid(),
      boardId: z.number().int().positive().safe(),
      sprintId: z.number().int().positive().safe().optional(),
      source: z.enum(["board", "backlog", "sprint"]),
      mode: z.enum(["replace", "add"]).default("add"),
      keys: z
        .array(z.string().regex(/^[A-Z][A-Z0-9]*-\d+$/))
        .min(1)
        .max(200),
    })
    .safeParse(body)
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid Jira selection" },
      { status: 400 },
    )
  const { slug, tableId, cloudId, boardId, sprintId, source, mode, keys } =
    parsed.data
  if (source === "sprint" && !sprintId)
    return NextResponse.json({ error: "Choose a sprint" }, { status: 400 })
  const dealer = await dealerForRequest(request, slug, tableId)
  if (!dealer)
    return NextResponse.json(
      { error: "Only the dealer can import tickets" },
      { status: 403 },
    )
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
  const client = createJiraReadClient(grant.accessToken)
  let values: { title: string; jiraKey: string; url: string }[]
  try {
    const resources = await client.listAccessibleResources()
    const site = resources.find((resource) => resource.id === cloudId)
    if (!site)
      return NextResponse.json(
        { error: "Site is not accessible" },
        { status: 403 },
      )
    const origin = jiraSiteOrigin(site.url)
    if (!origin)
      return NextResponse.json({ error: "Invalid Jira site" }, { status: 502 })
    const issues =
      source === "sprint" && sprintId
        ? await client.listSprintIssues(cloudId, boardId, sprintId)
        : source === "board"
          ? await client.listBoardIssues(cloudId, boardId)
          : await client.listBoardBacklog(cloudId, boardId)
    const selected = new Set(keys)
    const matching = topLevel(issues).filter((issue) => selected.has(issue.key))
    if (matching.length !== selected.size)
      return NextResponse.json(
        {
          error:
            "Some tickets are no longer in this list. Refresh and try again.",
        },
        { status: 409 },
      )
    values = matching
      .map((issue) =>
        ticketSchema.parse({
          title: issue.fields.summary ?? issue.key,
          jiraKey: issue.key,
          url: `${origin}/browse/${issue.key}`,
        }),
      )
      .map((value) => ({
        title: value.title,
        jiraKey: value.jiraKey!,
        url: value.url!,
      }))
  } catch {
    return NextResponse.json(
      {
        error:
          "Could not import Jira tickets. Check access and ticket titles, then try again.",
      },
      { status: 502 },
    )
  }
  const result = await db.transaction(async (tx) => {
    const [table] = await tx
      .select({ dealerId: pokerTable.dealerId, status: pokerTable.status })
      .from(pokerTable)
      .where(eq(pokerTable.id, tableId))
      .for("update")
    if (
      !table ||
      table.dealerId !== dealer.session.user.id ||
      table.status !== "open"
    )
      return null
    if (mode === "replace")
      await refundRemovedTickets(
        tx,
        tableId,
        table.dealerId,
        unfinalisedTickets(tableId),
      )
    const removed =
      mode === "replace"
        ? await tx
            .delete(ticket)
            .where(unfinalisedTickets(tableId))
            .returning({ id: ticket.id })
        : []
    const existing = await tx
      .select({ jiraKey: ticket.jiraKey })
      .from(ticket)
      .where(eq(ticket.tableId, tableId))
    const existingKeys = new Set(existing.map((item) => item.jiraKey))
    const unique = values.filter((value) => !existingKeys.has(value.jiraKey))
    if (unique.length) {
      const [max] = await tx
        .select({ value: sql<number>`coalesce(max(${ticket.order}), 0)` })
        .from(ticket)
        .where(eq(ticket.tableId, tableId))
      await tx.insert(ticket).values(
        unique.map((value, i) => ({
          ...value,
          tableId,
          order: Number(max.value) + i + 1,
        })),
      )
    }
    return { imported: unique.length, removed: removed.length }
  })
  if (result === null)
    return NextResponse.json(
      { error: "You are no longer the dealer" },
      { status: 403 },
    )
  if (result.imported || result.removed) await publishChanged(tableId)
  return NextResponse.json({
    imported: result.imported,
    skipped: values.length - result.imported,
    removed: result.removed,
  })
}
