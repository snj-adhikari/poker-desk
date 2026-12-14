"use client"

import { useEffect, useId, useRef, useState } from "react"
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
  type: z.string().nullable().optional().default(null),
  url: linkSchema,
})
const issuesSchema = z.array(
  z.object({
    key: z.string(),
    title: z.string(),
    status: z.string().nullable(),
    assignee: z.string().nullable(),
    points: z.number().nullable(),
    url: linkSchema.optional().default(null),
    preview: z.string().nullable().optional().default(null),
    subtasks: z.array(subtaskSchema).optional().default([]),
  }),
)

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
            {sub.type && <span className={styles.meta}>{sub.type}</span>}
            {sub.status && <span className={styles.meta}>{sub.status}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function JiraImport({
  slug,
  tableId,
}: {
  slug: string
  tableId: string
}) {
  const router = useRouter()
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
  const [busy, setBusy] = useState(false)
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
    fetch(url("sites"), { cache: "no-store" })
      .then(async (r) => {
        if (r.status === 401) return
        const data = sitesSchema.parse(await responseData(r))
        if (!active) return
        setSites(data)
        setConnected(true)
        if (!defaultsApplied.current.site) {
          const match = data.find(
            (s) => s.name.trim().toLowerCase() === DEFAULTS.site,
          )
          if (match) void applyDefaults(match.id, match.name)
        }
      })
      .catch(() => {
        if (active)
          setError("Jira is unavailable. Check your connection and try again.")
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, tableId])

  async function applyDefaults(cloudId: string, name: string) {
    defaultsApplied.current.site = true
    setSite(cloudId)
    setSiteName(name)
    setBusy(true)
    try {
      const boardList = choicesSchema.parse(
        await responseData(await fetch(url("boards", { cloudId }))),
      )
      setBoards(boardList)
      const boardMatch = boardList.find(
        (b) => b.name.trim().toLowerCase() === DEFAULTS.board,
      )
      if (!boardMatch) return
      defaultsApplied.current.board = true
      const boardId = String(boardMatch.id)
      setBoard(boardId)
      const sprintList = choicesSchema.parse(
        await responseData(await fetch(url("sprints", { cloudId, boardId }))),
      )
      setSprints(sprintList)
      const sprintMatch = sprintList.find(
        (s) => s.name.trim().toLowerCase() === DEFAULTS.sprint,
      )
      if (!sprintMatch) return
      defaultsApplied.current.sprint = true
      const sv = String(sprintMatch.id)
      setSprintValue(sv)
      sprintInfo.current = { source: "sprint", sprintId: sprintMatch.id }
      const data = issuesSchema.parse(
        await responseData(
          await fetch(
            url("issues", {
              cloudId,
              boardId,
              source: "sprint",
              sprintId: sv,
            }),
          ),
        ),
      )
      const slice = data.slice(0, 200)
      setIssues(slice)
      setSelected(new Set(slice.map((i) => i.key)))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load defaults")
    } finally {
      setBusy(false)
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
        fetch(url("sites"), { cache: "no-store" })
          .then(async (r) => {
            const fetched = sitesSchema.parse(await responseData(r))
            setSites(fetched)
            setConnected(true)
            setDialogOpen(true)
            if (!defaultsApplied.current.site) {
              const match = fetched.find(
                (s) => s.name.trim().toLowerCase() === DEFAULTS.site,
              )
              if (match) void applyDefaults(match.id, match.name)
            }
          })
          .catch(() =>
            setError(
              "Jira is unavailable. Check your connection and try again.",
            ),
          )
      } else {
        setError(errorMessage(data.reason ?? null, data.detail ?? null))
      }
    }

    window.addEventListener("message", onMessage)
    const pollId = setInterval(() => {
      if (popup.closed) cleanup()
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
    setBusy(true)
    try {
      setBoards(
        choicesSchema.parse(
          await responseData(await fetch(url("boards", { cloudId: value }))),
        ),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load Jira boards")
    } finally {
      setBusy(false)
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
    setBusy(true)
    try {
      setSprints(
        choicesSchema.parse(
          await responseData(
            await fetch(url("sprints", { cloudId: site, boardId: value })),
          ),
        ),
      )
    } catch {
      setError("Could not load sprints.")
    } finally {
      setBusy(false)
    }
  }

  async function selectSprint(value: string, manual = false) {
    if (manual) defaultsApplied.current.sprint = true
    setSprintValue(value)
    setIssues([])
    setSelected(new Set())
    if (!value) return
    setBusy(true)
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
      setBusy(false)
    }
  }

  async function importSelected() {
    if (selected.size === 0) return
    setBusy(true)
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
            ...(source === "sprint" ? { sprintId } : {}),
            keys: Array.from(selected),
          }),
        }),
      )
      setDialogOpen(false)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not import tickets")
    } finally {
      setBusy(false)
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
      {connected ? (
        <div className={styles.connectedRow}>
          <span className={styles.chip}>{siteName || "Jira"}</span>
          <Button variant="secondary" disabled aria-label="Connected">
            ✓ Connected
          </Button>
          <button
            className={styles.disconnect}
            onClick={() => {
              setConnected(false)
              setSiteName("")
            }}
          >
            Disconnect
          </button>
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Pick tickets
          </Button>
        </div>
      ) : (
        <Button variant="secondary" onClick={openPopup}>
          Connect
        </Button>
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
                onClick={() => setSelected(new Set(issues.map((i) => i.key)))}
              >
                Select all
              </button>
              <button onClick={() => setSelected(new Set())}>Clear all</button>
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
                  onClick={() => toggleCard(issue.key)}
                  role="checkbox"
                  aria-checked={selected.has(issue.key)}
                  aria-label={`${issue.key} ${issue.title}`}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") {
                      e.preventDefault()
                      toggleCard(issue.key)
                    }
                  }}
                >
                  <span className={styles.cardTitle}>{issue.title}</span>
                  {issue.preview && (
                    <span className={styles.preview}>{issue.preview}</span>
                  )}
                  <span className={styles.metaRow}>
                    {issue.status && (
                      <span className={styles.meta}>{issue.status}</span>
                    )}
                    {issue.assignee && (
                      <span className={styles.meta}>{issue.assignee}</span>
                    )}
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
                  <span className={styles.points}>{issue.points}</span>
                )}
                <button
                  className={styles.removeCard}
                  aria-label={`Remove ${issue.key}`}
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
            <Button onClick={() => void importSelected()} disabled={busy}>
              Import {selected.size}{" "}
              {selected.size === 1 ? "ticket" : "tickets"}
            </Button>
          )}
          {busy && <p role="status">Loading…</p>}
          {error && <p role="alert">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}
