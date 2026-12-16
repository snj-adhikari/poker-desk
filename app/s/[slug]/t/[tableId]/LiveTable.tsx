"use client"

import { useRouter } from "next/navigation"
import {
  useEffect,
  useOptimistic,
  useReducer,
  useRef,
  useState,
  useTransition,
} from "react"
import { ArguePopup } from "@/components/ui/ArguePopup"
import { Button } from "@/components/ui/Button"
import { CardGuide } from "@/components/ui/CardGuide"
import { Confetti } from "@/components/ui/Confetti"
import { Deck } from "@/components/ui/Deck"
import { FeltTable } from "@/components/ui/FeltTable"
import { Modal } from "@/components/ui/Modal"
import { useChipFlights } from "@/components/ui/useChipFlights"
import { OptionalTickets } from "@/components/ui/OptionalTickets"
import { ResultsPopup } from "@/components/ui/ResultsPopup"
import { StartPanel } from "@/components/ui/StartPanel"
import { TicketPanel } from "@/components/ui/TicketPanel"
import stageStyles from "@/components/ui/TableStage.module.css"
import { toast } from "@/components/ui/Toast"
import { WinnerWindow } from "@/components/ui/WinnerWindow"
import { computeBonuses } from "@/lib/chips-results"
import { scriptedVotes } from "@/lib/mock"
import type { ActionState } from "@/lib/spaces/actions"
import { payoutPlan, potOf, potOwners } from "@/lib/chip-flight"
import { computeChipResult } from "@/lib/chips"
import {
  initialTable,
  summarise,
  summariseByRole,
  tableReducer,
  type ParticipantRole,
  type PlayVote,
  type RevealPayload,
  type TablePlay,
} from "@/lib/table"
import {
  addTicket,
  advanceTicket,
  agreeEstimate,
  argueRound,
  castVote,
  clearTickets,
  clearVotes,
  closeArgue,
  editTicket,
  finaliseTicket,
  removeTicket,
  revealRound,
  setParticipantRole,
  startRound,
  startFreeRound,
  startOpenRound,
  submitArgue,
  submitPenaltyVote,
} from "@/lib/tables/actions"
import { assignChipColours, chipColourFor } from "@/lib/chip-colour"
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
  titleAction?: React.ReactNode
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
  titleAction,
}: Props) {
  const [state, dispatch] = useReducer(
    tableReducer,
    tickets.length,
    initialTable,
  )
  const [guide, setGuide] = useState(false)
  const [rolePrompted, setRolePrompted] = useState(false)
  const [editing, setEditing] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const router = useRouter()
  const [revealData, setRevealData] = useState<RevealPayload | null>(null)
  const [revealing, setRevealing] = useOptimistic(false)
  const [starting, setStarting] = useOptimistic(false)
  const overlay =
    play?.round?.status === "voting" && revealData?.roundId === play.round.id
      ? revealData
      : null

  const view = play
    ? {
        ticketIndex: Math.max(
          0,
          tickets.findIndex((t) => t.id === play.ticketId),
        ),
        round: play.round?.n ?? 0,
        phase: overlay ? "revealed" : (play.round?.status ?? "voting"),
        votes: votesOf(overlay?.votes ?? play.votes),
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
  const unassignedKey = ephemeral
    .filter((p) => !(p.userId in suits))
    .map((p) => p.userId)
    .join(",")
  useEffect(() => {
    if (!unassignedKey) return
    for (const userId of unassignedKey.split(",")) {
      assignSuit(table.id, userId).then((index) =>
        setSuits((prev) => ({ ...prev, [userId]: index })),
      )
    }
  }, [unassignedKey, table.id])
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
  const chipBalances = { ...play?.chipBalances, ...overlay?.chipBalances }
  const chipLedger = overlay?.chipLedger ?? play?.chipLedger ?? []
  const myRole = roles[ME] as ParticipantRole | undefined
  const showRolePrompt = !!play && !rolePrompted && myRole === undefined

  const roleStats = summary ? summariseByRole(votes, roles) : []
  const chipResult = !voting && play ? computeChipResult(votes, roles) : null
  const flightResult = voting ? null : computeChipResult(votes, roles)
  const tableRef = useRef<HTMLElement>(null)
  const chipColours = assignChipColours(
    [...(dealer ? [dealer] : []), ...players].map((m) => m.userId),
    suits,
  )
  const payout = payoutPlan(flightResult, votes)
  const potSettled = useChipFlights({
    rootRef: tableRef,
    votes,
    voting,
    roundKey: `${ticketId}:${view.round}`,
    payout,
    colourOf: (userId) => chipColours.get(userId) ?? chipColourFor(userId),
  })
  const pot = voting ? potOf(votes) : potSettled ? 0 : (flightResult?.pot ?? 0)
  const chipDeltaOf = (userId: string) => {
    const entry = chipLedger.find((e) => e.userId === userId)
    if (!entry) return undefined
    const delta = entry.winnings - entry.blind
    return delta === 0 ? undefined : delta
  }
  const winners =
    chipResult && !chipResult.refunded
      ? chipResult.winners.map((w) => ({
          userId: w.userId,
          name: member(w.userId)?.name ?? w.userId,
          chips: w.amount,
        }))
      : []
  const showWinner = winners.length > 0 && !voting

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

  function startFromPanel() {
    startTransition(async () => {
      setStarting(true)
      const first = tickets[0]
      const { error } = await (first
        ? startRound(space.slug, table.id, first.id)
        : startOpenRound(space.slug, table.id))
      if (error) toast.error(error)
    })
  }

  function reveal() {
    if (roundId)
      return startTransition(async () => {
        setRevealing(true)
        const { error, reveal: data } = await revealRound(
          space.slug,
          table.id,
          roundId,
        )
        if (error) {
          toast.error(error)
          return
        }
        if (!data) return
        setRevealData(data)
        startTransition(() => router.refresh())
      })
    dispatch({ type: "reveal" })
    const s = summarise(state.votes, space.deck)
    if (s.consensus) toast.success(`Consensus on ${s.estimate} ${space.unit}`)
  }

  function argue() {
    if (roundId) return run(() => argueRound(space.slug, table.id, roundId))
    dispatch({ type: "argue" })
  }

  function accept(value: string) {
    if (!roundId) return dispatch({ type: "accept", value })
    run(() => agreeEstimate(space.slug, table.id, { roundId, value }))
  }

  function seatProps(m: Member, index: number) {
    const value = votes[m.userId] || undefined
    const voted = m.userId in votes
    let result: "consensus" | "high" | "low" | undefined
    if (summary?.consensus) result = "consensus"
    else if (summary?.high.includes(m.userId)) result = "high"
    else if (summary?.low.includes(m.userId)) result = "low"
    let seat: "thinking" | "idle" | "voted" | "revealed" = "idle"
    if (voted)
      seat = voting && !(revealing && m.userId === ME) ? "voted" : "revealed"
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

  const isDealer = table.dealerId === ME
  const preRound = !!play && !roundId
  const atTable = present.length
    ? people.filter((m) => present.some((p) => p.userId === m.userId))
    : people
  const startPeople = [
    ...(dealer ? [dealer] : []),
    ...atTable.filter((m) => m.userId !== table.dealerId),
  ].map((m) => ({
    id: m.userId,
    name: m.name,
    seed: m.avatarSeed,
    avatarStyle: m.avatarStyle,
    dealer: m.userId === table.dealerId,
  }))

  const argues = play?.argues ?? {}
  const argueClosedAt = play?.argueClosedAt ?? null
  const penaltyVotes = play?.penaltyVotes ?? {}
  const finalise = play?.finalise ?? null

  const { lowestUserId, penalty } = (() => {
    if (!summary || view.phase === "voting")
      return { lowestUserId: null, penalty: false }
    const numeric = Object.entries(votes)
      .map(([id, v]) => ({ id, n: Number(v) }))
      .filter(({ n }) => Number.isFinite(n) && n > 0)
    if (!numeric.length) return { lowestUserId: null, penalty: false }
    const min = Math.min(...numeric.map(({ n }) => n))
    const lowest = numeric.filter(({ n }) => n === min)
    if (lowest.length !== 1) return { lowestUserId: null, penalty: false }
    return { lowestUserId: lowest[0].id, penalty: true }
  })()

  const bonuses = (() => {
    if (!finalise || !summary?.mean) return []
    return computeBonuses(
      votes,
      argues,
      finalise.value,
      space.deck,
      summary.mean,
    )
  })()
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h1>{table.name}</h1>
          {titleAction}
        </div>
        <div className={styles.headerActions}>
          {play && isDealer && tickets.length > 0 && (
            <Button
              variant="danger"
              disabled={pending}
              onClick={() => setClearOpen(true)}
            >
              Clear tickets
            </Button>
          )}
          <Button
            variant="ghost"
            aria-expanded={guide}
            onClick={() => setGuide(!guide)}
          >
            {guide ? "Hide card guide" : "Card guide"}
          </Button>
        </div>
      </header>
      <Modal
        open={clearOpen}
        title="Clear all tickets and start a fresh round?"
        onClose={() => !pending && setClearOpen(false)}
        footer={
          <>
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => setClearOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const { error } = await clearTickets(space.slug, table.id)
                  if (error) toast.error(error)
                  else setClearOpen(false)
                })
              }
            >
              {pending ? "Clearing…" : "Clear tickets"}
            </Button>
          </>
        }
      >
        <p>
          Tickets that are not finalised, and their votes, are removed.
          Finalised tickets and chip results stay.
        </p>
      </Modal>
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
          status={
            preRound
              ? "Not started"
              : accepted
                ? "Done"
                : voting
                  ? "Voting now"
                  : "Revealed"
          }
          statusTone={
            preRound
              ? "neutral"
              : accepted
                ? "success"
                : voting
                  ? "live"
                  : "neutral"
          }
        >
          <p className={styles.note}>
            {view.round ? `Round ${view.round} · ` : ""}
            {ticket
              ? `ticket ${view.ticketIndex + 1} of ${tickets.length}`
              : preRound
                ? "Waiting for the dealer to start"
                : "No ticket needed"}
            {accepted && ` · accepted ${accepted} ${space.unit}`}
            {view.previous &&
              ` · last round median ${summarise(view.previous, space.deck).median ?? "none"}`}
          </p>
        </TicketPanel>

        <FeltTable
          tableRef={tableRef}
          pot={preRound ? undefined : pot}
          dimmed={preRound}
          loading={preRound && (!isDealer || starting)}
          potOwners={potOwners(votes, payout, voting)}
          chipColours={chipColours}
          seats={[...(dealer ? [dealer] : []), ...players].map((m, i) => ({
            id: m.userId,
            ...seatProps(m, i),
          }))}
        >
          <div
            className={preRound ? undefined : styles.centre}
            aria-live={preRound ? undefined : "polite"}
          >
            {preRound ? (
              <StartPanel
                ticketCount={tickets.length}
                firstTicket={
                  tickets[0]
                    ? { key: tickets[0].jiraKey, title: tickets[0].title }
                    : undefined
                }
                people={startPeople}
                isDealer={isDealer}
                starting={starting}
                disabled={pending}
                onStart={startFromPanel}
              />
            ) : summary ? (
              <ResultsPopup
                summary={summary}
                roleStats={roleStats}
                argues={argues}
                bonuses={bonuses}
                nameOf={(id) => member(id)?.name ?? id}
                finalised={!!finalise}
              />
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
          {!preRound && !ticket && tickets.length > 0 && (
            <Button onClick={() => startOn(tickets[0])} disabled={pending}>
              Start ticket
            </Button>
          )}
          {started && voting && (
            <Button onClick={reveal} disabled={!voters || pending}>
              {revealing ? "Revealing…" : "Reveal cards"}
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
          {play &&
            ticketId &&
            view.phase !== "voting" &&
            !finalise &&
            summary?.estimate && (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() =>
                  run(() =>
                    finaliseTicket(
                      space.slug,
                      table.id,
                      ticketId,
                      summary.estimate!,
                    ),
                  )
                }
              >
                Finalise {summary.estimate}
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

      {summary?.consensus && view.phase !== "voting" && (
        <p className={styles.agreedBanner} role="status">
          Everyone agreed — consensus reached!
        </p>
      )}

      {view.phase === "arguing" && play && roundId && (
        <ArguePopup
          deck={space.deck}
          unit={space.unit}
          currentValue={votes[ME]}
          myArgue={argues[ME]}
          argueClosed={!!argueClosedAt}
          isDealer={isDealer}
          pending={pending}
          onSubmit={(value) =>
            run(() => submitArgue(space.slug, table.id, value))
          }
          onClose={() => run(() => closeArgue(space.slug, table.id, roundId))}
        />
      )}

      {play &&
        roundId &&
        view.phase !== "voting" &&
        penalty &&
        lowestUserId &&
        ME !== lowestUserId &&
        ME !== table.dealerId &&
        !penaltyVotes[ME] && (
          <div
            className={styles.penaltyVote}
            role="group"
            aria-label="Penalty vote"
          >
            <p>
              <strong>{member(lowestUserId)?.name ?? lowestUserId}</strong> had
              the lowest estimate. Penalty vote:
            </p>
            <Button
              size="sm"
              variant="secondary"
              disabled={pending}
              onClick={() =>
                run(() =>
                  submitPenaltyVote(space.slug, table.id, roundId, "deduct"),
                )
              }
            >
              Deduct
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() =>
                run(() =>
                  submitPenaltyVote(space.slug, table.id, roundId, "keep"),
                )
              }
            >
              Keep
            </Button>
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
        disabled={preRound || revealing || (!voting && (!!ticket || !play))}
        onChange={vote}
        suit={suitOf(ME)}
      />

      {play && isDealer && (
        <OptionalTickets
          jira={
            <JiraImport
              slug={space.slug}
              tableId={table.id}
              ticketCount={tickets.length}
            />
          }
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

      {showWinner && <Confetti />}
      {showWinner && <WinnerWindow winners={winners} currentUserId={ME} />}
    </main>
  )
}

const votesOf = (votes: PlayVote[]) =>
  Object.fromEntries(votes.map((v) => [v.userId, v.value ?? ""]))
