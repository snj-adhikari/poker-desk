"use client"

import {
  useEffect,
  useOptimistic,
  useReducer,
  useRef,
  useState,
  useTransition,
} from "react"
import { ArgueItem } from "@/components/ui/ArgueItem"
import { Button } from "@/components/ui/Button"
import { CardGuide } from "@/components/ui/CardGuide"
import { Deck } from "@/components/ui/Deck"
import { Input } from "@/components/ui/Input"
import { FeltTable } from "@/components/ui/FeltTable"
import { OptionalTickets } from "@/components/ui/OptionalTickets"
import { TicketPanel } from "@/components/ui/TicketPanel"
import stageStyles from "@/components/ui/TableStage.module.css"
import { Timer } from "@/components/ui/Timer"
import { toast } from "@/components/ui/Toast"
import { argueReasons, scriptedVotes } from "@/lib/mock"
import type { ActionState } from "@/lib/spaces/actions"
import { computeChipResult } from "@/lib/chips"
import {
  initialTable,
  summarise,
  summariseByRole,
  tableReducer,
  type ParticipantRole,
  type PlayVote,
  type TablePlay,
} from "@/lib/table"
import {
  addArgument,
  addTicket,
  advanceTicket,
  agreeEstimate,
  argueRound,
  castVote,
  clearVotes,
  editTicket,
  removeTicket,
  revealRound,
  setParticipantRole,
  startRound,
  startFreeRound,
} from "@/lib/tables/actions"
import { suitFromIndex, suitPalette } from "@/lib/player-suit"
import { assignSuit } from "@/lib/tables/suits"
import type { Member, Space, Table, Ticket } from "@/lib/types"
import { Members } from "./Members"
import { JiraImport } from "./JiraImport"
import { ShareTable } from "./ShareTable"
import { TableChat } from "./TableChat"
import styles from "./table.module.css"
import { TicketForm } from "./TicketForm"
import { useTableRealtime } from "./useTableRealtime"

interface Props {
  space: Space
  table: Table
  members: Member[]
  tickets: Ticket[]
  currentUserId: string
  demo?: boolean
  play?: TablePlay
  suits?: Record<string, number>
}

export function LiveTable({
  space,
  table,
  members,
  tickets,
  currentUserId: ME,
  demo,
  play,
  suits: initialSuits = {},
}: Props) {
  const [state, dispatch] = useReducer(
    tableReducer,
    tickets.length,
    initialTable,
  )
  const [guide, setGuide] = useState(false)
  const [rolePrompted, setRolePrompted] = useState(false)
  const [seconds, setSeconds] = useState(120)
  const [posts, setPosts] = useState<string[]>([])
  const [draft, setDraft] = useState("")
  const [editing, setEditing] = useState(false)
  const [pending, startTransition] = useTransition()
  const argueHeading = useRef<HTMLHeadingElement>(null)

  const view = play
    ? {
        ticketIndex: Math.max(
          0,
          tickets.findIndex((t) => t.id === play.ticketId),
        ),
        round: play.round?.n ?? 0,
        phase: play.round?.status ?? "voting",
        votes: votesOf(play.votes),
        previous: play.previous.length ? votesOf(play.previous) : undefined,
      }
    : state
  const [myVote, setMyVote] = useOptimistic(view.votes[ME])
  const votes = myVote ? { ...view.votes, [ME]: myVote } : view.votes
  const roundId = play?.round?.id
  const started = !play || !!roundId
  const ticket: Ticket | undefined = play
    ? tickets.find((t) => t.id === play.ticketId)
    : tickets[view.ticketIndex]
  const ticketId = ticket?.id
  const voting = view.phase === "voting"
  const summary = voting ? undefined : summarise(votes, space.deck)
  const currentMember = members.find((m) => m.userId === ME)
  const [suits, setSuits] = useState<Record<string, number>>(initialSuits)
  const present = useTableRealtime({
    enabled: !demo && !!play,
    slug: space.slug,
    tableId: table.id,
    name: currentMember?.name ?? "Player",
    seed: currentMember?.avatarSeed ?? ME,
  })
  const ephemeral = present.filter(
    (person) => !members.some((member) => member.userId === person.userId),
  )
  const ephemeralIds = ephemeral.map((p) => p.userId).join(",")
  useEffect(() => {
    const unassigned = ephemeral.filter((p) => !(p.userId in suits))
    if (!unassigned.length) return
    for (const p of unassigned) {
      assignSuit(table.id, p.userId).then((index) =>
        setSuits((prev) => ({ ...prev, [p.userId]: index })),
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ephemeralIds, table.id])
  const people = [
    ...members,
    ...ephemeral.map((person) => ({
      userId: person.userId,
      spaceId: space.id,
      name: person.name,
      role: "member" as const,
      avatarSeed: person.seed,
      avatarStyle: "",
    })),
  ]
  const dealer = people.find((m) => m.userId === table.dealerId)
  const players = people.filter((m) => m.userId !== table.dealerId)
  const suitOf = (userId: string) => {
    const idx = suits[userId]
    return idx !== undefined ? suitPalette(suitFromIndex(idx)) : undefined
  }
  const accepted = play
    ? ticket?.finalEstimate
    : state.accepted[state.ticketIndex]
  const voters = Object.keys(votes).length
  const member = (id: string) => people.find((m) => m.userId === id)

  const roles = play?.roles ?? {}
  const chipBalances = play?.chipBalances ?? {}
  const chipLedger = play?.chipLedger ?? []
  const myRole = roles[ME] as ParticipantRole | undefined
  const showRolePrompt = !!play && !rolePrompted && myRole === undefined

  const roleStats = summary ? summariseByRole(votes, roles) : []
  const chipResult = !voting && play ? computeChipResult(votes, roles) : null
  const pot = chipLedger.reduce((s, e) => s + e.blind, 0)
  const chipDeltaOf = (userId: string) => {
    const entry = chipLedger.find((e) => e.userId === userId)
    if (!entry) return undefined
    const delta = entry.winnings - entry.blind
    return delta === 0 ? undefined : delta
  }

  useEffect(() => {
    if (state.phase !== "voting") return
    const script = (demo && ticketId && scriptedVotes[ticketId]) || []
    const votes = script[Math.min(state.round, script.length) - 1] ?? {}
    // ponytail: scripted timers stand in for realtime votes until presence exists
    const timers = Object.entries(votes).map(([userId, value], i) =>
      setTimeout(
        () => dispatch({ type: "vote", userId, value }),
        1500 + i * 900,
      ),
    )
    return () => timers.forEach(clearTimeout)
  }, [demo, state.phase, state.round, ticketId])

  useEffect(() => {
    if (view.phase !== "arguing") return
    argueHeading.current?.focus()
    const id = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [view.phase])

  const run = (action: () => Promise<ActionState>) =>
    startTransition(async () => {
      const { error } = await action()
      if (error) toast.error(error)
    })

  function vote(value: string) {
    if (!play) return dispatch({ type: "vote", userId: ME, value })
    startTransition(async () => {
      setMyVote(value)
      const { error } = await castVote(space.slug, table.id, {
        roundId: !voting && !ticket ? null : (roundId ?? null),
        value,
      })
      if (error) toast.error(error)
    })
  }

  function startOn(next?: Ticket) {
    if (next) run(() => startRound(space.slug, table.id, next.id))
  }

  function reveal() {
    if (roundId) return run(() => revealRound(space.slug, table.id, roundId))
    dispatch({ type: "reveal" })
    const s = summarise(state.votes, space.deck)
    if (s.consensus) toast.success(`Consensus on ${s.estimate} ${space.unit}`)
  }

  function argue() {
    setSeconds(120)
    setPosts([])
    if (roundId) return run(() => argueRound(space.slug, table.id, roundId))
    dispatch({ type: "argue" })
  }

  function accept(value: string) {
    if (!roundId) return dispatch({ type: "accept", value })
    run(() => agreeEstimate(space.slug, table.id, { roundId, value }))
  }

  function post(body: string) {
    if (!roundId) return setPosts([...posts, body])
    run(() => addArgument(space.slug, table.id, { roundId, body }))
  }

  const reasonOf = (id: string) =>
    play
      ? play.arguments.findLast((a) => a.userId === id)?.body
      : demo && argueReasons[id]

  function seatProps(m: Member, index: number) {
    const value = votes[m.userId] || undefined
    const voted = m.userId in votes
    let result: "consensus" | "high" | "low" | undefined
    if (summary?.consensus) result = "consensus"
    else if (summary?.high.includes(m.userId)) result = "high"
    else if (summary?.low.includes(m.userId)) result = "low"
    let seat: "thinking" | "idle" | "voted" | "revealed" = "idle"
    if (voted) seat = voting ? "voted" : "revealed"
    else if (voting) seat = "thinking"
    const balance = chipBalances[m.userId]
    return {
      name: m.name,
      seed: m.avatarSeed,
      avatarStyle: m.avatarStyle,
      you: m.userId === ME,
      host: m.userId === table.dealerId,
      tableRole: (roles[m.userId] as ParticipantRole) ?? null,
      index,
      value,
      result: value && Number.isFinite(Number(value)) ? result : undefined,
      state: seat,
      suit: suitOf(m.userId),
      chips: balance,
      chipDelta: chipDeltaOf(m.userId),
    }
  }

  const outliers = summary
    ? [
        ...summary.high.map((id) => ({ id, outlier: "high" as const })),
        ...summary.low.map((id) => ({ id, outlier: "low" as const })),
      ]
    : []
  const me = member(ME)
  const outlierIds = new Set(outliers.map((o) => o.id))
  const thread = play
    ? play.arguments.filter((a) => !outlierIds.has(a.userId))
    : me
      ? posts.map((body, i) => ({ id: String(i), userId: ME, body }))
      : []
  const isDealer = table.dealerId === ME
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
      {!demo && isDealer && table.status === "open" && (
        <ShareTable
          slug={space.slug}
          tableId={table.id}
          visibility={table.visibility}
        />
      )}
      {guide && <CardGuide values={space.deck} unit={space.unit} />}

      {showRolePrompt && (
        <div className={styles.rolePrompt} role="group" aria-label="Your role">
          <span>Your role:</span>
          <Button
            variant="secondary"
            onClick={() => {
              setRolePrompted(true)
              run(() => setParticipantRole(space.slug, table.id, "dev"))
            }}
          >
            Dev
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setRolePrompted(true)
              run(() => setParticipantRole(space.slug, table.id, "qa"))
            }}
          >
            QA
          </Button>
          <Button variant="ghost" onClick={() => setRolePrompted(true)}>
            Skip
          </Button>
        </div>
      )}

      <Members
        present={present}
        members={members}
        dealerId={table.dealerId}
        currentUserId={ME}
        suits={
          new Map(
            people
              .map((p) => [p.userId, suitOf(p.userId)] as const)
              .filter(
                (e): e is [string, NonNullable<ReturnType<typeof suitOf>>] =>
                  e[1] !== undefined,
              ),
          )
        }
      />

      <div className={stageStyles.stage}>
        <TicketPanel
          ticketKey={ticket?.jiraKey}
          href={ticket?.url}
          title={ticket?.title ?? "Open estimation"}
          description={ticket?.description}
          status={accepted ? "Done" : voting ? "Voting now" : "Revealed"}
          statusTone={accepted ? "success" : voting ? "live" : "neutral"}
        >
          <p className={styles.note}>
            {view.round ? `Round ${view.round} · ` : ""}
            {ticket
              ? `ticket ${view.ticketIndex + 1} of ${tickets.length}`
              : "No ticket needed"}
            {accepted && ` · accepted ${accepted} ${space.unit}`}
            {view.previous &&
              ` · last round median ${summarise(view.previous, space.deck).median ?? "none"}`}
          </p>
        </TicketPanel>

        <FeltTable
          seats={[...(dealer ? [dealer] : []), ...players].map((m, i) => ({
            id: m.userId,
            ...seatProps(m, i),
          }))}
        >
          <div className={styles.centre} aria-live="polite">
            {summary ? (
              <>
                <dl className={styles.stats}>
                  <div>
                    <dt>Max</dt>
                    <dd>{summary.maxValue ?? "-"}</dd>
                  </div>
                  <div>
                    <dt>Min</dt>
                    <dd>{summary.minValue ?? "-"}</dd>
                  </div>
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
                {roleStats.map((rs) => (
                  <dl key={rs.role} className={styles.stats}>
                    <div>
                      <dt>{rs.role.toUpperCase()} max</dt>
                      <dd>{rs.max}</dd>
                    </div>
                    <div>
                      <dt>{rs.role.toUpperCase()} min</dt>
                      <dd>{rs.min}</dd>
                    </div>
                  </dl>
                ))}
                {chipResult && (
                  <div className={styles.chipInfo}>
                    <p className={styles.chipNote}>Pot: {pot} chips</p>
                    {chipResult.refunded ? (
                      <p className={styles.chipNote}>
                        All equal — blinds refunded
                      </p>
                    ) : (
                      <ul className={styles.winners}>
                        {chipResult.winners.map((w) => (
                          <li key={w.userId}>
                            <strong>
                              {member(w.userId)?.name ?? w.userId}
                            </strong>
                            {" wins "}+{w.amount}{" "}
                            <span className={styles.chipMeta}>
                              (dist {w.distance.toFixed(1)} from avg{" "}
                              {w.groupAvg.toFixed(1)})
                            </span>
                          </li>
                        ))}
                        {chipResult.dealerTopUp > 0 && (
                          <li className={styles.chipMeta}>
                            Dealer pool covers {chipResult.dealerTopUp} chip
                            {chipResult.dealerTopUp > 1 ? "s" : ""}
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p>
                {voters} of {people.length} voted
              </p>
            )}
          </div>
        </FeltTable>
      </div>

      {isDealer && (
        <div
          className={styles.controls}
          role="group"
          aria-label="Dealer controls"
        >
          {!ticket && tickets.length > 0 && (
            <Button onClick={() => startOn(tickets[0])} disabled={pending}>
              Start ticket
            </Button>
          )}
          {started && voting && (
            <Button onClick={reveal} disabled={!voters || pending}>
              Reveal cards
            </Button>
          )}
          {ticket && summary?.consensus && summary.estimate && !accepted && (
            <Button
              onClick={() => accept(summary.estimate!)}
              disabled={pending}
            >
              Accept {summary.estimate}
            </Button>
          )}
          {view.phase === "revealed" && !summary?.consensus && (
            <Button onClick={argue} disabled={pending}>
              Argue
            </Button>
          )}
          {!voting && (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                play
                  ? ticket
                    ? startOn(ticket)
                    : roundId &&
                      run(() => startFreeRound(space.slug, table.id, roundId))
                  : dispatch({ type: "revote" })
              }
            >
              Re-vote
            </Button>
          )}
          {play && roundId && voting && voters > 0 && (
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() =>
                run(() => clearVotes(space.slug, table.id, roundId))
              }
            >
              Clear votes
            </Button>
          )}
          {ticket && tickets.length > 0 && (
            <Button
              variant="ghost"
              disabled={pending || view.ticketIndex >= tickets.length - 1}
              onClick={() =>
                play
                  ? roundId &&
                    run(() => advanceTicket(space.slug, table.id, roundId))
                  : dispatch({ type: "next" })
              }
            >
              Next ticket
            </Button>
          )}
        </div>
      )}

      {view.phase === "arguing" && (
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
                avatarStyle={member(id)?.avatarStyle}
                value={votes[id]}
                outlier={outlier}
                reason={reasonOf(id) || "No reason posted yet."}
                index={i}
              />
            ))}
            {thread.map((a) => (
              <ArgueItem
                key={a.id}
                name={member(a.userId)?.name ?? "Former member"}
                seed={member(a.userId)?.avatarSeed}
                avatarStyle={member(a.userId)?.avatarStyle}
                value={votes[a.userId] || "-"}
                reason={a.body}
              />
            ))}
          </ul>
          <form
            className={styles.post}
            onSubmit={(e) => {
              e.preventDefault()
              if (!draft.trim()) return
              post(draft.trim())
              setDraft("")
            }}
          >
            <Input
              label="Your argument"
              maxLength={280}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button type="submit" variant="secondary" disabled={pending}>
              Post
            </Button>
          </form>
        </section>
      )}

      {showRolePrompt && (
        <div
          className={styles.rolePrompt}
          role="group"
          aria-label="Set your role"
        >
          <p>Are you Dev or QA? (affects chip pot grouping)</p>
          <div className={styles.roleButtons}>
            <Button
              variant="secondary"
              onClick={() => {
                setRolePrompted(true)
                run(() => setParticipantRole(space.slug, table.id, "dev"))
              }}
            >
              Dev
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setRolePrompted(true)
                run(() => setParticipantRole(space.slug, table.id, "qa"))
              }}
            >
              QA
            </Button>
            <Button variant="ghost" onClick={() => setRolePrompted(true)}>
              Skip
            </Button>
          </div>
        </div>
      )}

      <Deck
        values={space.deck}
        unit={space.unit}
        value={!voting && !ticket && play ? undefined : votes[ME]}
        legend={
          !voting && !ticket && play
            ? `Start a new estimate (${space.unit})`
            : undefined
        }
        disabled={!voting && (!!ticket || !play)}
        onChange={vote}
        suit={suitOf(ME)}
      />

      {play && isDealer && (
        <OptionalTickets
          jira={<JiraImport slug={space.slug} tableId={table.id} />}
        >
          {ticket && (
            <div className={styles.controls}>
              <Button variant="ghost" onClick={() => setEditing(!editing)}>
                {editing ? "Cancel edit" : "Edit ticket"}
              </Button>
              <Button
                variant="danger"
                disabled={pending}
                onClick={() => {
                  if (confirm(`Remove "${ticket.title}" and its votes?`))
                    run(() => removeTicket(space.slug, table.id, ticket.id))
                }}
              >
                Remove ticket
              </Button>
            </div>
          )}
          {editing && ticket && (
            <TicketForm
              key={ticket.id}
              ticket={ticket}
              submitLabel="Save ticket"
              disabled={pending}
              onSubmit={(input) =>
                run(async () => {
                  const result = await editTicket(
                    space.slug,
                    table.id,
                    ticket.id,
                    input,
                  )
                  if (!result.error) setEditing(false)
                  return result
                })
              }
            />
          )}
          <TicketForm
            submitLabel="Add ticket"
            disabled={pending}
            onSubmit={(input) =>
              run(() => addTicket(space.slug, table.id, input))
            }
          />
        </OptionalTickets>
      )}

      {play && !demo && (
        <TableChat slug={space.slug} tableId={table.id} currentUserId={ME} />
      )}
    </main>
  )
}

const votesOf = (votes: PlayVote[]) =>
  Object.fromEntries(votes.map((v) => [v.userId, v.value ?? ""]))
