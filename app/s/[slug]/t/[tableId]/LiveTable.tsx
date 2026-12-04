"use client"

import { useEffect, useReducer, useRef, useState } from "react"
import { ArgueItem } from "@/components/ui/ArgueItem"
import { Button } from "@/components/ui/Button"
import { CardGuide } from "@/components/ui/CardGuide"
import { Deck } from "@/components/ui/Deck"
import { Input } from "@/components/ui/Input"
import { Seat } from "@/components/ui/Seat"
import { TicketPanel } from "@/components/ui/TicketPanel"
import { Timer } from "@/components/ui/Timer"
import { toast } from "@/components/ui/Toast"
import { argueReasons, scriptedVotes } from "@/lib/mock"
import { initialTable, summarise, tableReducer } from "@/lib/table"
import type { Member, Space, Table, Ticket } from "@/lib/types"
import styles from "./table.module.css"

interface Props {
  space: Space
  table: Table
  members: Member[]
  tickets: Ticket[]
  currentUserId: string
  demo?: boolean
}

export function LiveTable({
  space,
  table,
  members,
  tickets,
  currentUserId: ME,
  demo,
}: Props) {
  const [state, dispatch] = useReducer(
    tableReducer,
    tickets.length,
    initialTable,
  )
  const [guide, setGuide] = useState(false)
  const [seconds, setSeconds] = useState(120)
  const [posts, setPosts] = useState<string[]>([])
  const [draft, setDraft] = useState("")
  const argueHeading = useRef<HTMLHeadingElement>(null)

  const ticket = tickets[state.ticketIndex]
  const voting = state.phase === "voting"
  const summary = voting ? undefined : summarise(state.votes, space.deck)
  const dealer = members.find((m) => m.userId === table.dealerId)
  const players = members.filter((m) => m.userId !== table.dealerId)
  const accepted = state.accepted[state.ticketIndex]
  const voters = Object.keys(state.votes).length
  const member = (id: string) => members.find((m) => m.userId === id)

  useEffect(() => {
    if (state.phase !== "voting") return
    const script = (demo && scriptedVotes[ticket.id]) || []
    const votes = script[Math.min(state.round, script.length) - 1] ?? {}
    // ponytail: scripted timers stand in for realtime votes until presence exists
    const timers = Object.entries(votes).map(([userId, value], i) =>
      setTimeout(
        () => dispatch({ type: "vote", userId, value }),
        1500 + i * 900,
      ),
    )
    return () => timers.forEach(clearTimeout)
  }, [demo, state.phase, state.round, ticket.id])

  useEffect(() => {
    if (state.phase !== "arguing") return
    argueHeading.current?.focus()
    const id = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [state.phase])

  function reveal() {
    dispatch({ type: "reveal" })
    const s = summarise(state.votes, space.deck)
    if (s.consensus) toast.success(`Consensus on ${s.estimate} ${space.unit}`)
  }

  function argue() {
    setSeconds(120)
    setPosts([])
    dispatch({ type: "argue" })
  }

  function seatProps(m: Member, index: number) {
    const value = state.votes[m.userId]
    let result: "consensus" | "high" | "low" | undefined
    if (summary?.consensus) result = "consensus"
    else if (summary?.high.includes(m.userId)) result = "high"
    else if (summary?.low.includes(m.userId)) result = "low"
    let seat: "thinking" | "idle" | "voted" | "revealed" = "idle"
    if (value) seat = voting ? "voted" : "revealed"
    else if (voting) seat = "thinking"
    return {
      name: m.name,
      seed: m.avatarSeed,
      you: m.userId === ME,
      host: m.userId === table.dealerId,
      index,
      value,
      result: value && Number.isFinite(Number(value)) ? result : undefined,
      state: seat,
    }
  }

  const outliers = summary
    ? [
        ...summary.high.map((id) => ({ id, outlier: "high" as const })),
        ...summary.low.map((id) => ({ id, outlier: "low" as const })),
      ]
    : []
  const me = member(ME)

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>{table.name}</h1>
        <Button
          variant="ghost"
          aria-expanded={guide}
          onClick={() => setGuide(!guide)}
        >
          {guide ? "Hide card guide" : "Card guide"}
        </Button>
      </header>
      {guide && <CardGuide values={space.deck} unit={space.unit} />}

      <TicketPanel
        ticketKey={ticket.jiraKey}
        title={ticket.title}
        status={accepted ? "Done" : voting ? "Voting now" : "Revealed"}
        statusTone={accepted ? "success" : voting ? "live" : "neutral"}
      >
        <p className={styles.note}>
          Round {state.round} · ticket {state.ticketIndex + 1} of{" "}
          {tickets.length}
          {accepted && ` · accepted ${accepted} ${space.unit}`}
          {state.previous &&
            ` · last round median ${summarise(state.previous, space.deck).median ?? "none"}`}
        </p>
      </TicketPanel>

      <section className={styles.felt} aria-label="Table">
        {dealer && <Seat {...seatProps(dealer, 0)} />}
        <div className={styles.centre} aria-live="polite">
          {summary ? (
            <dl className={styles.stats}>
              <div>
                <dt>Mean</dt>
                <dd>{summary.mean ?? "-"}</dd>
              </div>
              <div>
                <dt>Median</dt>
                <dd>{summary.median ?? "-"}</dd>
              </div>
              <div>
                <dt>Spread</dt>
                <dd>{summary.spread ?? "-"}</dd>
              </div>
              <div>
                <dt>Result</dt>
                <dd>{summary.consensus ? "Consensus" : "Conflict"}</dd>
              </div>
            </dl>
          ) : (
            <p>
              {voters} of {members.length} voted
            </p>
          )}
        </div>
        <ol className={styles.arc}>
          {players.map((m, i) => (
            <li
              key={m.userId}
              style={
                {
                  "--a": `${160 - (i * 140) / Math.max(1, players.length - 1)}deg`,
                } as React.CSSProperties
              }
            >
              <Seat {...seatProps(m, i + 1)} />
            </li>
          ))}
        </ol>
      </section>

      {table.dealerId === ME && (
        <div
          className={styles.controls}
          role="group"
          aria-label="Dealer controls"
        >
          {voting && (
            <Button onClick={reveal} disabled={!voters}>
              Reveal cards
            </Button>
          )}
          {summary?.consensus && summary.estimate && !accepted && (
            <Button
              onClick={() =>
                dispatch({ type: "accept", value: summary.estimate! })
              }
            >
              Accept {summary.estimate}
            </Button>
          )}
          {state.phase === "revealed" && !summary?.consensus && (
            <Button onClick={argue}>Argue</Button>
          )}
          {!voting && (
            <Button
              variant="secondary"
              onClick={() => dispatch({ type: "revote" })}
            >
              Re-vote
            </Button>
          )}
          <Button variant="ghost" onClick={() => dispatch({ type: "next" })}>
            Next ticket
          </Button>
        </div>
      )}

      {state.phase === "arguing" && (
        <section className={styles.argue} aria-labelledby="argue-heading">
          <div className={styles.header}>
            <h2 id="argue-heading" ref={argueHeading} tabIndex={-1}>
              Argue the outliers
            </h2>
            <Timer seconds={seconds} />
          </div>
          <ul className={styles.thread}>
            {outliers.map(({ id, outlier }, i) => (
              <ArgueItem
                key={`${outlier}-${id}`}
                name={member(id)?.name ?? id}
                seed={member(id)?.avatarSeed}
                value={state.votes[id]}
                outlier={outlier}
                reason={(demo && argueReasons[id]) || "No reason posted yet."}
                index={i}
              />
            ))}
            {me &&
              posts.map((body, i) => (
                <ArgueItem
                  key={i}
                  name={me.name}
                  seed={me.avatarSeed}
                  value={state.votes[ME] ?? "-"}
                  reason={body}
                />
              ))}
          </ul>
          <form
            className={styles.post}
            onSubmit={(e) => {
              e.preventDefault()
              if (!draft.trim()) return
              setPosts([...posts, draft.trim()])
              setDraft("")
            }}
          >
            <Input
              label="Your argument"
              maxLength={280}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button type="submit" variant="secondary">
              Post
            </Button>
          </form>
        </section>
      )}

      <Deck
        values={space.deck}
        unit={space.unit}
        value={state.votes[ME]}
        disabled={!voting}
        onChange={(value) => dispatch({ type: "vote", userId: ME, value })}
      />
    </main>
  )
}
