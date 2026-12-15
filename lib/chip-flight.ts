import { BLIND, type ChipResult } from "@/lib/chips"

export interface Rect {
  left: number
  top: number
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

export const MAX_FLYING = 6

export const centreOf = (r: Rect): Point => ({
  x: r.left + r.width / 2,
  y: r.top + r.height / 2,
})

export function flightOffset(from: Rect, to: Rect) {
  const a = centreOf(from)
  const b = centreOf(to)
  return { dx: b.x - a.x, dy: b.y - a.y }
}

export function toLocal(point: Point, root: Rect, border = { x: 0, y: 0 }) {
  return { x: point.x - root.left - border.x, y: point.y - root.top - border.y }
}

export function blindVoters(votes: Record<string, string>) {
  return Object.entries(votes)
    .filter(([, value]) => Number(value) > 0)
    .map(([userId]) => userId)
}

export const potOf = (votes: Record<string, string>) =>
  blindVoters(votes).length * BLIND

export function newVoters(prev: ReadonlySet<string> | null, current: string[]) {
  return prev ? current.filter((id) => !prev.has(id)) : []
}

export function payoutPlan(
  result: ChipResult | null,
  votes: Record<string, string>,
) {
  if (!result || result.pot === 0) return []
  if (result.refunded)
    return blindVoters(votes).map((userId) => ({ userId, count: BLIND }))
  return result.winners.map((w) => ({
    userId: w.userId,
    count: Math.min(w.amount, MAX_FLYING),
  }))
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export const RECOLOUR_MS = 350

export const votingOwners = (votes: Record<string, string>) =>
  blindVoters(votes).sort()

export function splitPortions(
  total: number,
  plan: { userId: string; count: number }[],
) {
  const weight = plan.reduce((sum, p) => sum + p.count, 0)
  if (total <= 0 || weight === 0) return []
  const shares = plan.map((p) => {
    const exact = (total * p.count) / weight
    return { userId: p.userId, count: Math.floor(exact), rest: exact % 1 }
  })
  let left = total - shares.reduce((sum, s) => sum + s.count, 0)
  for (const s of [...shares].sort((a, b) => b.rest - a.rest)) {
    if (left-- <= 0) break
    s.count += 1
  }
  return shares
    .filter((s) => s.count > 0)
    .map(({ userId, count }) => ({ userId, count }))
}

export const recolourOwners = (
  total: number,
  plan: { userId: string; count: number }[],
) =>
  splitPortions(total, plan).flatMap(({ userId, count }) =>
    Array<string>(count).fill(userId),
  )

export const potOwners = (
  votes: Record<string, string>,
  plan: { userId: string; count: number }[],
  voting: boolean,
) =>
  voting ? votingOwners(votes) : recolourOwners(blindVoters(votes).length, plan)
