const HOST = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.atlassian\.net$/
const KEY = /^[A-Z][A-Z0-9]*-\d+$/

interface StatusLike {
  name?: string
  statusCategory?: { key?: string } | null
}

export interface NestableIssue {
  key: string
  fields: {
    issuetype?: {
      name?: string
      subtask?: boolean
      hierarchyLevel?: number
    } | null
    status?: StatusLike | null
    assignee?: { displayName?: string } | null
    parent?: { key: string } | null
    subtasks?: {
      key: string
      fields?: {
        summary?: string
        status?: StatusLike | null
        issuetype?: { name?: string } | null
        assignee?: { displayName?: string } | null
      }
    }[]
  }
}

function isDone(status?: StatusLike | null): boolean {
  return status?.statusCategory?.key === "done"
}

export function jiraSiteOrigin(value: string): string | null {
  try {
    const url = new URL(value)
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      !HOST.test(url.hostname)
    )
      return null
    return url.origin
  } catch {
    return null
  }
}

export function issueUrl(origin: string | null, key: string): string | null {
  return origin && KEY.test(key) ? `${origin}/browse/${key}` : null
}

export function isJiraIssueUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      jiraSiteOrigin(url.origin) !== null &&
      /^\/browse\/[A-Z][A-Z0-9]*-\d+$/.test(url.pathname) &&
      !url.search &&
      !url.hash
    )
  } catch {
    return false
  }
}

export function isTopLevel(issue: NestableIssue): boolean {
  const type = issue.fields.issuetype
  return (
    !!type &&
    type.subtask !== true &&
    (type.hierarchyLevel ?? 0) <= 0 &&
    !/^epic$|sub-?task/i.test((type.name ?? "").trim()) &&
    !isDone(issue.fields.status)
  )
}

export function topLevel<T extends NestableIssue>(issues: T[]): T[] {
  return issues.filter(isTopLevel)
}

export interface SubtaskSummary {
  key: string
  title: string
  status: string | null
  statusCategory: string | null
  assignee: string | null
  type: string | null
}

export function subtasksOf(
  parent: NestableIssue,
  all: NestableIssue[],
): SubtaskSummary[] {
  const found = new Map<string, SubtaskSummary>()
  for (const sub of parent.fields.subtasks ?? [])
    if (!isDone(sub.fields?.status))
      found.set(sub.key, {
        key: sub.key,
        title: sub.fields?.summary ?? sub.key,
        status: sub.fields?.status?.name ?? null,
        statusCategory: sub.fields?.status?.statusCategory?.key ?? null,
        assignee: sub.fields?.assignee?.displayName ?? null,
        type: sub.fields?.issuetype?.name ?? null,
      })
  for (const issue of all) {
    const { parent: link, status, issuetype, assignee } = issue.fields
    if (link?.key !== parent.key || found.has(issue.key) || isDone(status))
      continue
    found.set(issue.key, {
      key: issue.key,
      title: (issue.fields as { summary?: string }).summary ?? issue.key,
      status: status?.name ?? null,
      statusCategory: status?.statusCategory?.key ?? null,
      assignee: assignee?.displayName ?? null,
      type: issuetype?.name ?? null,
    })
  }
  return [...found.values()]
}
