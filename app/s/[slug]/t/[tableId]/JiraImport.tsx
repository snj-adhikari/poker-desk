"use client"

import { useEffect, useId, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
import { Select } from "@/components/ui/Select"
import { isJiraIssueUrl } from "@/lib/jira/issues"
import styles from "./JiraImport.module.css"

const DEFAULTS = {
  site: "driveau",
  board: "marketplace consumer board",
  sprint: "mc tech grooming",
} as const

const sitesSchema = z.array(z.object({ id: z.string(), name: z.string() }))
const choicesSchema = z.array(z.object({ id: z.number(), name: z.string() }))
const linkSchema = z.string().refine(isJiraIssueUrl).nullable()
const subtaskSchema = z.object({
  key: z.string(),
  title: z.string(),
  status: z.string().nullable(),
  statusCategory: z.string().nullable().optional().default(null),
  assignee: z.string().nullable().optional().default(null),
  type: z.string().nullable().optional().default(null),
  url: linkSchema,
})
const issuesSchema = z.array(
  z.object({
    key: z.string(),
    title: z.string(),
    status: z.string().nullable(),
    statusCategory: z.string().nullable().optional().default(null),
    assignee: z.string().nullable(),
    points: z.number().nullable(),
    url: linkSchema.optional().default(null),
    subtasks: z.array(subtaskSchema).optional().default([]),
  }),
)

const defaultsSchema = z.object({
  boards: choicesSchema,
  board: z.number().nullable(),
  sprints: choicesSchema,
  sprint: z.number().nullable(),
  issues: issuesSchema,
})

async function responseData(response: Response): Promise<unknown> {
  const data: unknown = await response.json()
  if (!response.ok) {
    const error = z.object({ error: z.string() }).safeParse(data)
    throw new Error(error.success ? error.data.error : "Jira request failed")
  }
  return data
}

function errorMessage(reason: string | null, detail: string | null): string {
  if (reason === "dealer")
    return "Only the dealer can connect Jira. Try connecting again."
  if (reason === "store")
    return "Could not save the Jira connection. Try connecting again."
  if (reason === "token")
    return `Atlassian rejected the connection${detail ? ` (${detail})` : ""}. Try connecting again.`
  return "Jira connection was not completed. Try connecting again."
}

const BLOCKING_LABELS = new Set([
  "Connecting to Jira…",
  "Refreshing Jira connection…",
  "Importing tickets…",
])

type ImportMode = "replace" | "add"

function Loading({ label }: { label: string }) {
  return (
    <p role="status" aria-live="polite" className={styles.loading}>
      <span className={styles.spinner} aria-hidden="true" />
      {label}
    </p>
  )
}

function StatusTag({
  status,
  category,
}: {
  status: string | null
  category: string | null
}) {
  if (!status) return null
  const tone =
    category === "done"
      ? styles.toneDone
      : category === "indeterminate"
        ? styles.toneProgress
        : styles.toneTodo
  return <span className={`${styles.tag} ${tone}`}>{status}</span>
}

function AssigneeTag({ name }: { name: string | null }) {
  if (!name)
    return (
      <span className={`${styles.tag} ${styles.unassigned}`}>Unassigned</span>
    )
  return (
    <span className={`${styles.tag} ${styles.assignee}`}>
      <span className={styles.avatar} aria-hidden="true">
        {Array.from(name)[0]?.toUpperCase()}
      </span>
      {name}
    </span>
  )
}

function Subtasks({
  parent,
  items,
}: {
  parent: string
  items: z.infer<typeof subtaskSchema>[]
}) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  return (
    <div className={styles.subtasks}>
      <button
        type="button"
        className={styles.disclosure}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Hide" : "Show"} {items.length}{" "}
        {items.length === 1 ? "subtask" : "subtasks"}
        <span className={styles.srOnly}> of {parent}</span>
      </button>
      <ul id={listId} className={styles.subtaskList} hidden={!open}>
        {items.map((sub) => (
          <li key={sub.key} className={styles.subtask}>
            {sub.url ? (
              <a
                className={styles.subtaskKey}
                href={sub.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {sub.key}
              </a>
            ) : (
              <span className={styles.subtaskKey}>{sub.key}</span>
            )}
            <span className={styles.subtaskTitle}>{sub.title}</span>
            {sub.type && (
              <span className={`${styles.tag} ${styles.typeTag}`}>
                {sub.type}
              </span>
            )}
            <StatusTag status={sub.status} category={sub.statusCategory} />
            <AssigneeTag name={sub.assignee} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function JiraImport({
  slug,
  tableId,
  ticketCount = 0,
}: {
  slug: string
  tableId: string
  ticketCount?: number
}) {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [connected, setConnected] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sites, setSites] = useState<z.infer<typeof sitesSchema>>([])
  const [boards, setBoards] = useState<z.infer<typeof choicesSchema>>([])
  const [sprints, setSprints] = useState<z.infer<typeof choicesSchema>>([])
  const [site, setSite] = useState("")
  const [board, setBoard] = useState("")
  const [sprintValue, setSprintValue] = useState("")
  const [issues, setIssues] = useState<z.infer<typeof issuesSchema>>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [siteName, setSiteName] = useState("")
  const [loading, setLoading] = useState<string | null>(
    "Checking Jira connection…",
  )
  const blocking =
    loading !== null && BLOCKING_LABELS.has(loading)
      ? loading
      : refreshing
        ? "Importing tickets…"
        : null
  const busy = loading !== null || refreshing
  const [error, setError] = useState(() => {
    if (typeof window === "undefined") return ""
    const p = new URLSearchParams(window.location.search)
    return p.get("jira") === "error"
      ? errorMessage(p.get("reason"), p.get("detail"))
      : ""
  })
  const defaultsApplied = useRef({ site: false, board: false, sprint: false })
  const sprintInfo = useRef<{ source: string; sprintId?: number }>({
    source: "",
  })
  const choiceCache = useRef(new Map<string, z.infer<typeof choicesSchema>>())

  function url(kind: string, extra: Record<string, string> = {}) {
    const params = new URLSearchParams({ slug, tableId, kind, ...extra })
    return `/api/jira/data?${params}`
  }

  useEffect(() => {
    if (!window.opener) return
    const params = new URLSearchParams(window.location.search)
    const jira = params.get("jira")
    if (!jira) return
    window.opener.postMessage(
      { jira, reason: params.get("reason"), detail: params.get("detail") },
      window.location.origin,
    )
    window.close()
  }, [])

  useEffect(() => {
    if (window.opener) return
    let active = true
    void refreshConnection(false, "Checking Jira connection…", () => active)
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, tableId])

  async function refreshConnection(
    openDialog: boolean,
    label: string,
    isActive: () => boolean = () => true,
  ) {
    setLoading(label)
    if (openDialog) choiceCache.current.clear()
    try {
      const r = await fetch(url("sites"), { cache: "no-store" })
      if (r.status === 401 && !openDialog) return
      const data = sitesSchema.parse(await responseData(r))
      if (!isActive()) return
      setSites(data)
      setConnected(true)
      if (openDialog) setDialogOpen(true)
      if (!defaultsApplied.current.site) {
        const match = data.find(
          (s) => s.name.trim().toLowerCase() === DEFAULTS.site,
        )
        if (match) await applyDefaults(match.id, match.name)
      }
    } catch {
      if (isActive())
        setError("Jira is unavailable. Check your connection and try again.")
    } finally {
      if (isActive()) setLoading(null)
    }
  }

  async function choices(
    kind: "boards" | "sprints",
    extra: Record<string, string>,
  ) {
    const key = url(kind, extra)
    const hit = choiceCache.current.get(key)
    if (hit) return hit
    const list = choicesSchema.parse(await responseData(await fetch(key)))
    choiceCache.current.set(key, list)
    return list
  }

  async function applyDefaults(cloudId: string, name: string) {
    defaultsApplied.current.site = true
    setSite(cloudId)
    setSiteName(name)
    setLoading("Loading tickets…")
    try {
      const data = defaultsSchema.parse(
        await responseData(
          await fetch(
            url("defaults", {
              cloudId,
              boardName: DEFAULTS.board,
              sprintName: DEFAULTS.sprint,
            }),
          ),
        ),
      )
      choiceCache.current.set(url("boards", { cloudId }), data.boards)
      setBoards(data.boards)
      if (data.board === null) return
      defaultsApplied.current.board = true
      const boardId = String(data.board)
      choiceCache.current.set(
        url("sprints", { cloudId, boardId }),
        data.sprints,
      )
      setBoard(boardId)
      setSprints(data.sprints)
      if (data.sprint === null) return
      defaultsApplied.current.sprint = true
      setSprintValue(String(data.sprint))
      sprintInfo.current = { source: "sprint", sprintId: data.sprint }
      const slice = data.issues.slice(0, 200)
      setIssues(slice)
      setSelected(new Set(slice.map((i) => i.key)))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load defaults")
    } finally {
      setLoading(null)
    }
  }

  function openPopup() {
    setError("")
    const connectUrl = `/api/jira/connect?slug=${encodeURIComponent(slug)}&tableId=${encodeURIComponent(tableId)}`
    const popup = window.open(
      connectUrl,
      "jira_connect",
      "width=560,height=680",
    )
    if (!popup) {
      setError(
        "Pop-ups are blocked. Enable pop-ups for this site and try again.",
      )
      return
    }

    function cleanup() {
      clearInterval(pollId)
      window.removeEventListener("message", onMessage)
    }

    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return
      const data = event.data as {
        jira?: string
        reason?: string
        detail?: string
      }
      if (!data.jira) return
      cleanup()
      if (data.jira === "connected") {
        void refreshConnection(true, "Connecting to Jira…")
      } else {
        setError(errorMessage(data.reason ?? null, data.detail ?? null))
      }
    }

    window.addEventListener("message", onMessage)
    const pollId = setInterval(() => {
      if (!popup.closed) return
      cleanup()
      void refreshConnection(false, "Refreshing Jira connection…")
    }, 500)
  }

  async function selectSite(value: string, manual = false) {
    if (manual) defaultsApplied.current.site = true
    setSite(value)
    setSiteName(sites.find((s) => s.id === value)?.name ?? "")
    setBoard("")
    setBoards([])
    setSprints([])
    setSprintValue("")
    setIssues([])
    setSelected(new Set())
    setError("")
    if (!value) return
    setLoading("Loading boards…")
    try {
      setBoards(await choices("boards", { cloudId: value }))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load Jira boards")
    } finally {
      setLoading(null)
    }
  }

  async function selectBoard(value: string, manual = false) {
    if (manual) defaultsApplied.current.board = true
    setBoard(value)
    setSprints([])
    setSprintValue("")
    setIssues([])
    setSelected(new Set())
    setError("")
    if (!value) return
    setLoading("Loading ticket lists…")
    try {
      setSprints(await choices("sprints", { cloudId: site, boardId: value }))
    } catch {
      setError("Could not load sprints.")
    } finally {
      setLoading(null)
    }
  }

  async function selectSprint(value: string, manual = false) {
    if (manual) defaultsApplied.current.sprint = true
    setSprintValue(value)
    setIssues([])
    setSelected(new Set())
    if (!value) return
    setLoading("Loading tickets…")
    setError("")
    try {
      const source = value === "board" || value === "backlog" ? value : "sprint"
      const extra: Record<string, string> = {
        cloudId: site,
        boardId: board,
        source,
      }
      if (source === "sprint") extra.sprintId = value
      sprintInfo.current = {
        source,
        sprintId: source === "sprint" ? Number(value) : undefined,
      }
      const data = issuesSchema.parse(
        await responseData(await fetch(url("issues", extra))),
      )
      const slice = data.slice(0, 200)
      setIssues(slice)
      setSelected(new Set(slice.map((i) => i.key)))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load tickets")
    } finally {
      setLoading(null)
    }
  }

  function requestImport() {
    if (selected.size === 0) return
    if (ticketCount > 0) setConfirmOpen(true)
    else void importSelected("add")
  }

  async function importSelected(mode: ImportMode) {
    if (selected.size === 0) return
    setConfirmOpen(false)
    setLoading("Importing tickets…")
    setError("")
    try {
      const { source, sprintId } = sprintInfo.current
      await responseData(
        await fetch("/api/jira/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug,
            tableId,
            cloudId: site,
            boardId: Number(board),
            source,
            mode,
            ...(source === "sprint" ? { sprintId } : {}),
            keys: Array.from(selected),
          }),
        }),
      )
      setDialogOpen(false)
      startRefresh(() => router.refresh())
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not import tickets")
    } finally {
      setLoading(null)
    }
  }

  function toggleCard(key: string) {
    setSelected((prev) => {
      const s = new Set(prev)
      if (s.has(key)) s.delete(key)
      else s.add(key)
      return s
    })
  }

  function removeCard(key: string) {
    setIssues((prev) => prev.filter((i) => i.key !== key))
    setSelected((prev) => {
      const s = new Set(prev)
      s.delete(key)
      return s
    })
  }

  return (
    <div className={styles.root}>
      <h3>Jira tickets</h3>
      {loading && !blocking && !dialogOpen && <Loading label={loading} />}
      {connected ? (
        <div className={styles.connectedRow}>
          <span className={styles.chip}>{siteName || "Jira"}</span>
          <Button variant="secondary" disabled aria-label="Connected">
            ✓ Connected
          </Button>
          <button
            className={styles.disconnect}
            disabled={busy}
            onClick={() => {
              setConnected(false)
              setSiteName("")
            }}
          >
            Disconnect
          </button>
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => setDialogOpen(true)}
          >
            Pick tickets
          </Button>
        </div>
      ) : (
        !busy && (
          <Button variant="secondary" onClick={openPopup}>
            Connect
          </Button>
        )
      )}
      {error && <p role="alert">{error}</p>}

      <Modal
        open={dialogOpen}
        title="Jira tickets"
        onClose={() => !busy && setDialogOpen(false)}
      >
        <div className={styles.dialog}>
          <div className={styles.selects}>
            <Select
              label="Jira site"
              value={site}
              disabled={busy}
              onChange={(e) => void selectSite(e.target.value, true)}
            >
              <option value="">Choose a site</option>
              {sites.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
            {site && (
              <Select
                label="Board"
                value={board}
                disabled={busy}
                onChange={(e) => void selectBoard(e.target.value, true)}
              >
                <option value="">Choose a board</option>
                {boards.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            )}
            {board && (
              <Select
                label="Ticket list"
                value={sprintValue}
                disabled={busy}
                onChange={(e) => void selectSprint(e.target.value, true)}
              >
                <option value="">Choose a list</option>
                <option value="board">All board tickets</option>
                <option value="backlog">Backlog</option>
                {sprints.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            )}
          </div>
          {issues.length > 0 && (
            <div className={styles.cardControls}>
              <button
                disabled={busy}
                onClick={() => setSelected(new Set(issues.map((i) => i.key)))}
              >
                Select all
              </button>
              <button disabled={busy} onClick={() => setSelected(new Set())}>
                Clear all
              </button>
              <span>
                {issues.length} {issues.length === 1 ? "ticket" : "tickets"} ·{" "}
                {selected.size} selected
              </span>
            </div>
          )}
          <ul className={styles.cards} role="list">
            {issues.map((issue) => (
              <li
                key={issue.key}
                className={`${styles.card}${selected.has(issue.key) ? ` ${styles.cardSelected}` : ""}`}
              >
                <div
                  className={styles.cardMain}
                  onClick={() => !busy && toggleCard(issue.key)}
                  role="checkbox"
                  aria-checked={selected.has(issue.key)}
                  aria-disabled={busy}
                  aria-label={`${issue.key} ${issue.title}`}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") {
                      e.preventDefault()
                      if (!busy) toggleCard(issue.key)
                    }
                  }}
                >
                  <span className={styles.cardTitle}>{issue.title}</span>
                  <span className={styles.metaRow}>
                    <StatusTag
                      status={issue.status}
                      category={issue.statusCategory}
                    />
                    <AssigneeTag name={issue.assignee} />
                  </span>
                </div>
                {issue.url ? (
                  <a
                    className={styles.keyChip}
                    href={issue.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {issue.key}
                  </a>
                ) : (
                  <span className={styles.keyChip}>{issue.key}</span>
                )}
                {issue.points != null && (
                  <span className={`${styles.tag} ${styles.points}`}>
                    {issue.points} {issue.points === 1 ? "pt" : "pts"}
                  </span>
                )}
                <button
                  className={styles.removeCard}
                  aria-label={`Remove ${issue.key}`}
                  disabled={busy}
                  onClick={() => removeCard(issue.key)}
                >
                  ×
                </button>
                {issue.subtasks.length > 0 && (
                  <Subtasks parent={issue.key} items={issue.subtasks} />
                )}
              </li>
            ))}
          </ul>
          {issues.length > 0 && selected.size > 0 && (
            <Button onClick={requestImport} disabled={busy}>
              Import {selected.size}{" "}
              {selected.size === 1 ? "ticket" : "tickets"}
            </Button>
          )}
          {loading && !blocking && dialogOpen && <Loading label={loading} />}
          {error && <p role="alert">{error}</p>}
        </div>
      </Modal>

      <Modal
        open={confirmOpen}
        title="Replace the round or add to it?"
        onClose={() => setConfirmOpen(false)}
        footer={
          <div className={styles.confirmActions}>
            <Button
              variant="danger"
              onClick={() => void importSelected("replace")}
            >
              Replace round
            </Button>
            <Button
              variant="secondary"
              onClick={() => void importSelected("add")}
            >
              Add to round
            </Button>
          </div>
        }
      >
        <p>
          Replace round removes the tickets that are not finalised and starts
          again at ticket 1 with your {selected.size} picked. Add to round keeps
          the current tickets and skips any already in the room.
        </p>
      </Modal>

      <Modal open={blocking !== null} title="Please wait">
        <Loading label={blocking ?? ""} />
      </Modal>
    </div>
  )
}
