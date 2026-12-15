export type Phase = "voting" | "revealed" | "arguing"

export interface TableState {
  ticketIndex: number
  ticketCount: number
  round: number
  phase: Phase
  votes: Record<string, string>
  previous?: Record<string, string>
  accepted: Record<number, string>
}

export type TableAction =
  | { type: "vote"; userId: string; value: string }
  | { type: "reveal" }
  | { type: "argue" }
  | { type: "revote" }
  | { type: "accept"; value: string }
  | { type: "next" }

export type ParticipantRole = "dev" | "qa"

export interface RoleStats {
  role: ParticipantRole
  max: string
  min: string
}

export interface Summary {
  mean?: number
  median?: number
  spread?: number
  consensus: boolean
  estimate?: string
  maxValue?: string
  minValue?: string
  high: string[]
  low: string[]
}

export const initialTable = (ticketCount: number): TableState => ({
  ticketIndex: 0,
  ticketCount,
  round: 1,
  phase: "voting",
  votes: {},
  accepted: {},
})

/** Consensus means every numeric vote sits within one deck step of the others. */
export function summarise(
  votes: Record<string, string>,
  deck: string[],
): Summary {
  const numeric = Object.entries(votes)
    .map(([userId, value]) => ({
      userId,
      n: Number(value),
      value,
    }))
    .filter((v) => Number.isFinite(v.n) && v.n > 0)
  if (numeric.length === 0) return { consensus: false, high: [], low: [] }

  const ordered = [
    ...new Set([
      ...deck.filter((v) => Number.isFinite(Number(v)) && Number(v) > 0),
      ...numeric.map((v) => v.value),
    ]),
  ].sort((a, b) => Number(a) - Number(b))
  const stepped = numeric.map((v) => ({
    ...v,
    step: ordered.indexOf(v.value),
  }))
  const ns = numeric.map((v) => v.n).sort((a, b) => a - b)
  const mid = Math.floor(ns.length / 2)
  const median = ns.length % 2 ? ns[mid] : (ns[mid - 1] + ns[mid]) / 2
  const mean = ns.reduce((a, b) => a + b, 0) / ns.length
  const steps = stepped.map((v) => v.step)
  const consensus = Math.max(...steps) - Math.min(...steps) <= 1
  const max = ns[ns.length - 1]
  const min = ns[0]
  const estimate = ordered.find((v) => Number(v) >= median)

  return {
    mean: Math.round(mean * 10) / 10,
    median,
    spread: max - min,
    consensus,
    estimate,
    maxValue: String(max),
    minValue: String(min),
    high: consensus
      ? []
      : numeric.filter((v) => v.n === max).map((v) => v.userId),
    low: consensus
      ? []
      : numeric.filter((v) => v.n === min).map((v) => v.userId),
  }
}

export function summariseByRole(
  votes: Record<string, string>,
  roles: Record<string, ParticipantRole>,
): RoleStats[] {
  const byRole = new Map<ParticipantRole, number[]>()
  for (const [userId, value] of Object.entries(votes)) {
    const role = roles[userId]
    if (!role) continue
    const n = Number(value)
    if (!Number.isFinite(n) || n <= 0) continue
    const list = byRole.get(role) ?? []
    list.push(n)
    byRole.set(role, list)
  }
  return [...byRole.entries()]
    .filter(([, ns]) => ns.length > 0)
    .map(([role, ns]) => ({
      role,
      max: String(Math.max(...ns)),
      min: String(Math.min(...ns)),
    }))
}

export function tableReducer(
  state: TableState,
  action: TableAction,
): TableState {
  switch (action.type) {
    case "vote":
      if (state.phase !== "voting") return state
      return {
        ...state,
        votes: { ...state.votes, [action.userId]: action.value },
      }
    case "reveal":
      if (state.phase !== "voting" || !Object.keys(state.votes).length)
        return state
      return { ...state, phase: "revealed" }
    case "argue":
      return state.phase === "revealed" ? { ...state, phase: "arguing" } : state
    case "revote":
      if (state.phase === "voting") return state
      return {
        ...state,
        phase: "voting",
        round: state.round + 1,
        votes: {},
        previous: state.votes,
      }
    case "accept":
      return {
        ...state,
        accepted: { ...state.accepted, [state.ticketIndex]: action.value },
      }
    case "next":
      return {
        ...initialTable(state.ticketCount),
        ticketIndex: (state.ticketIndex + 1) % state.ticketCount,
        accepted: state.accepted,
      }
  }
}

export interface PlayVote {
  userId: string
  value: string | null
  confidence: number | null
}

export interface TablePlay {
  ticketId: string | null
  round: { id: string; n: number; status: Phase } | null
  votes: PlayVote[]
  previous: PlayVote[]
  arguments: { id: string; userId: string; body: string }[]
  roles: Record<string, ParticipantRole>
  chipBalances: Record<string, number>
  chipLedger: { userId: string; blind: number; winnings: number }[]
  argues: Record<string, string>
  argueClosedAt: Date | null
  penaltyVotes: Record<string, "deduct" | "keep">
  finalise: { value: string; at: Date } | null
}

export interface RevealPayload {
  roundId: string
  votes: PlayVote[]
  chipLedger: { userId: string; blind: number; winnings: number }[]
  chipBalances: Record<string, number>
}

export const hideVotes = (
  votes: PlayVote[],
  status: Phase,
  viewerId: string,
): PlayVote[] =>
  status === "voting"
    ? votes.map((v) =>
        v.userId === viewerId ? v : { ...v, value: null, confidence: null },
      )
    : votes

export const canAgree = (status: Phase, value: string, deck: string[]) =>
  status !== "voting" &&
  Number.isFinite(Number(value)) &&
  Number(value) > 0 &&
  (deck.includes(value) || Number(value) <= 999)
