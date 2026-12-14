"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"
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

function errorMessage(reason: string | null, detail: string | null): string {
  if (reason === "dealer")
    return "Only the dealer can connect Jira. Try connecting again."
  if (reason === "store")
    return "Could not save the Jira connection. Try connecting again."
  if (reason === "token")
    return `Atlassian rejected the connection${detail ? ` (${detail})` : ""}. Try connecting again.`
  return "Jira connection was not completed. Try connecting again."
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
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(() => {
    if (typeof window === "undefined") return ""
    const p = new URLSearchParams(window.location.search)
    return p.get("jira") === "error"
      ? errorMessage(p.get("reason"), p.get("detail"))
      : ""
  })
  const [message, setMessage] = useState("")

  function url(kind: string, extra: Record<string, string> = {}) {
    const params = new URLSearchParams({ slug, tableId, kind, ...extra })
    return `/api/jira/data?${params}`
  }

  // Popup context: relay OAuth result to opener and close immediately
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

  // Normal context: check if already connected
  useEffect(() => {
    if (window.opener) return
    let active = true
    fetch(url("sites"), { cache: "no-store" })
      .then(async (r) => {
        if (r.status === 401) return
        const data = sitesSchema.parse(await responseData(r))
        if (active) {
          setSites(data)
          setConnected(true)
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

  async function selectSite(value: string) {
    setSite(value)
    setBoard("")
    setBoards([])
    setSprints([])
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
    setSprints([])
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

  async function selectSprint(value: string) {
    if (!value) return
    setBusy(true)
    setError("")
    setMessage("")
    try {
      const source = value === "board" || value === "backlog" ? value : "sprint"
      const extra: Record<string, string> = {
        cloudId: site,
        boardId: board,
        source,
      }
      if (source === "sprint") extra.sprintId = value
      const issues = issuesSchema.parse(
        await responseData(await fetch(url("issues", extra))),
      )
      const keys = issues.slice(0, 200).map((i) => i.key)
      if (keys.length === 0) {
        setMessage("No tickets found in this list.")
        setBusy(false)
        return
      }
      const result = importSchema.parse(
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
              ...(source === "sprint" ? { sprintId: Number(value) } : {}),
              keys,
            }),
          }),
        ),
      )
      setMessage(
        `Imported ${result.imported} ${result.imported === 1 ? "ticket" : "tickets"}.${result.skipped ? ` ${result.skipped} skipped.` : ""}`,
      )
      setDialogOpen(false)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not import tickets")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.root}>
      <h3>Jira tickets</h3>
      {connected ? (
        <Button variant="secondary" onClick={() => setDialogOpen(true)}>
          Pick tickets
        </Button>
      ) : (
        <Button variant="secondary" onClick={openPopup}>
          Connect
        </Button>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      <Modal
        open={dialogOpen}
        title="Jira tickets"
        onClose={() => !busy && setDialogOpen(false)}
      >
        <div className={styles.dialog}>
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
              <span className={inputStyles.label}>Sprint</span>
              <select
                className={inputStyles.input}
                value=""
                disabled={busy}
                onChange={(e) => void selectSprint(e.target.value)}
              >
                <option value="">Choose a sprint</option>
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
          {busy && <p role="status">Importing…</p>}
          {error && <p role="alert">{error}</p>}
        </div>
      </Modal>
    </div>
  )
}
