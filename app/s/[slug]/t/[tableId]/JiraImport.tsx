"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { Button } from "@/components/ui/Button"
import inputStyles from "@/components/ui/Input.module.css"
import styles from "./JiraImport.module.css"

const sitesSchema = z.array(z.object({ id: z.string(), name: z.string() }))
const choicesSchema = z.array(z.object({ id: z.number(), name: z.string() }))
const issuesSchema = z.array(z.object({ key: z.string(), title: z.string() }))
const importSchema = z.object({ imported: z.number(), skipped: z.number() })

async function responseData(response: Response): Promise<unknown> {
  const data: unknown = await response.json()
  if (!response.ok) {
    const error = z.object({ error: z.string() }).safeParse(data)
    throw new Error(error.success ? error.data.error : "Jira request failed")
  }
  return data
}

export function JiraImport({
  slug,
  tableId,
}: {
  slug: string
  tableId: string
}) {
  const router = useRouter()
  const [sites, setSites] = useState<z.infer<typeof sitesSchema>>([])
  const [boards, setBoards] = useState<z.infer<typeof choicesSchema>>([])
  const [sprints, setSprints] = useState<z.infer<typeof choicesSchema>>([])
  const [issues, setIssues] = useState<z.infer<typeof issuesSchema>>([])
  const [site, setSite] = useState("")
  const [board, setBoard] = useState("")
  const [sprint, setSprint] = useState("")
  const [selected, setSelected] = useState<string[]>([])
  const [connected, setConnected] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  function url(kind: string, extra: Record<string, string> = {}) {
    const params = new URLSearchParams({ slug, tableId, kind, ...extra })
    return `/api/jira/data?${params}`
  }

  useEffect(() => {
    let active = true
    async function load() {
      const params = new URLSearchParams(window.location.search)
      if (params.get("jira") === "error") {
        const reason = params.get("reason")
        const detail = params.get("detail")
        const messages: Record<string, string> = {
          token: `Atlassian rejected the connection${detail ? ` (${detail})` : ""}. Try connecting again.`,
          dealer: "Only the dealer can connect Jira. Try connecting again.",
          store: "Could not save the Jira connection. Try connecting again.",
        }
        setError(
          messages[reason ?? ""] ??
            "Jira connection was not completed. Try connecting again.",
        )
      }
      try {
        const response = await fetch(url("sites"), { cache: "no-store" })
        if (response.status === 401) return
        const data = sitesSchema.parse(await responseData(response))
        if (active) {
          setSites(data)
          setConnected(true)
        }
      } catch {
        if (active)
          setError("Jira is unavailable. Check your connection and try again.")
      }
    }
    void load()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, tableId])

  async function selectSite(value: string) {
    setSite(value)
    setBoard("")
    setSprint("")
    setBoards([])
    setSprints([])
    setIssues([])
    setSelected([])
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

  async function selectBoard(value: string) {
    setBoard(value)
    setSprint("")
    setSprints([])
    setIssues([])
    setSelected([])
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
      setError("Could not load sprints. You can still try the backlog.")
    } finally {
      setBusy(false)
    }
  }

  async function selectSprint(value: string) {
    setSprint(value)
    setIssues([])
    setSelected([])
    setError("")
    if (!value) return
    setBusy(true)
    try {
      const source = value === "board" || value === "backlog" ? value : "sprint"
      const extra: Record<string, string> = {
        cloudId: site,
        boardId: board,
        source,
      }
      if (source === "sprint") extra.sprintId = value
      setIssues(
        issuesSchema.parse(
          await responseData(await fetch(url("issues", extra))),
        ),
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load Jira tickets")
    } finally {
      setBusy(false)
    }
  }

  async function importTickets() {
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const response = await fetch("/api/jira/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          tableId,
          cloudId: site,
          boardId: Number(board),
          source:
            sprint === "board" || sprint === "backlog" ? sprint : "sprint",
          ...(sprint !== "board" && sprint !== "backlog"
            ? { sprintId: Number(sprint) }
            : {}),
          keys: selected,
        }),
      })
      const result = importSchema.parse(await responseData(response))
      setMessage(
        `Imported ${result.imported} ${result.imported === 1 ? "ticket" : "tickets"}.${result.skipped ? ` ${result.skipped} already in this table.` : ""}`,
      )
      setSelected([])
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not import Jira tickets")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.root}>
      <h3>Import from Jira</h3>
      <p>
        Connect Atlassian to choose a board and import tickets. Access is
        read-only.
      </p>
      <form method="post" action="/api/jira/connect">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="tableId" value={tableId} />
        <Button type="submit" variant="secondary">
          Connect to Atlassian
        </Button>
      </form>
      {connected && (
        <>
          <label className={inputStyles.wrapper}>
            <span className={inputStyles.label}>Jira site</span>
            <select
              className={inputStyles.input}
              value={site}
              disabled={busy}
              onChange={(e) => void selectSite(e.target.value)}
            >
              <option value="">Choose a site</option>
              {sites.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          {site && (
            <label className={inputStyles.wrapper}>
              <span className={inputStyles.label}>Board</span>
              <select
                className={inputStyles.input}
                value={board}
                disabled={busy}
                onChange={(e) => void selectBoard(e.target.value)}
              >
                <option value="">Choose a board</option>
                {boards.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {board && (
            <label className={inputStyles.wrapper}>
              <span className={inputStyles.label}>Ticket list</span>
              <select
                className={inputStyles.input}
                value={sprint}
                disabled={busy}
                onChange={(e) => void selectSprint(e.target.value)}
              >
                <option value="">Choose a list</option>
                <option value="board">All board tickets</option>
                <option value="backlog">Backlog</option>
                {sprints.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {issues.length > 0 && (
            <>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() =>
                  setSelected(issues.slice(0, 200).map((issue) => issue.key))
                }
              >
                {issues.length > 200
                  ? "Select first 200 tickets"
                  : "Select all tickets"}
              </Button>
              <fieldset className={styles.issues}>
                <legend>Select tickets</legend>
                {issues.map((issue) => (
                  <label key={issue.key}>
                    <input
                      type="checkbox"
                      checked={selected.includes(issue.key)}
                      disabled={busy}
                      onChange={(e) =>
                        setSelected((previous) =>
                          e.target.checked
                            ? [...previous, issue.key]
                            : previous.filter((key) => key !== issue.key),
                        )
                      }
                    />
                    {issue.key} — {issue.title}
                  </label>
                ))}
              </fieldset>
              <Button
                variant="secondary"
                disabled={
                  busy || selected.length === 0 || selected.length > 200
                }
                onClick={() => void importTickets()}
              >
                Import selected tickets
              </Button>
              {selected.length > 200 && (
                <p>Select at most 200 tickets per import.</p>
              )}
            </>
          )}
          {sprint && !busy && issues.length === 0 && !error && (
            <p>No tickets found in this list.</p>
          )}
        </>
      )}
      {busy && <p role="status">Loading Jira…</p>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
