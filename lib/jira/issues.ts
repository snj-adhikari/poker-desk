const PREVIEW_LENGTH = 160
const MAX_DEPTH = 24
const MAX_NODES = 5000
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
    parent?: { key: string } | null
    subtasks?: {
      key: string
      fields?: {
        summary?: string
        status?: StatusLike | null
        issuetype?: { name?: string } | null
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
        type: sub.fields?.issuetype?.name ?? null,
      })
  for (const issue of all) {
    const { parent: link, status, issuetype } = issue.fields
    if (link?.key !== parent.key || found.has(issue.key) || isDone(status))
      continue
    found.set(issue.key, {
      key: issue.key,
      title: (issue.fields as { summary?: string }).summary ?? issue.key,
      status: status?.name ?? null,
      type: issuetype?.name ?? null,
    })
  }
  return [...found.values()]
}

export function flattenText(value: unknown): string {
  const parts: string[] = []
  let nodes = 0
  const walk = (node: unknown, depth: number) => {
    if (parts.join(" ").length > PREVIEW_LENGTH * 4) return
    if (typeof node === "string") {
      parts.push(node)
      return
    }
    if (!node || typeof node !== "object" || depth > MAX_DEPTH) return
    if (++nodes > MAX_NODES) return
    const { type, text, attrs, content } = node as {
      type?: unknown
      text?: unknown
      attrs?: { text?: unknown; shortName?: unknown }
      content?: unknown
    }
    if (type === "text" && typeof text === "string") parts.push(text)
    else if (type === "mention" || type === "emoji") {
      const label = attrs?.text ?? attrs?.shortName
      if (typeof label === "string") parts.push(label)
    } else if (type === "hardBreak") parts.push(" ")
    if (Array.isArray(content)) {
      for (const child of content) walk(child, depth + 1)
      parts.push(" ")
    }
  }
  walk(value, 0)
  return parts.join("")
}

export function descriptionPreview(value: unknown): string | null {
  const text = flattenText(value)
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (!text) return null
  const chars = Array.from(text)
  return chars.length > PREVIEW_LENGTH
    ? `${chars.slice(0, PREVIEW_LENGTH).join("").trimEnd()}…`
    : text
}
