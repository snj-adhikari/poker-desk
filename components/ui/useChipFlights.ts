"use client"

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react"
import {
  blindVoters,
  centreOf,
  flightOffset,
  newVoters,
  prefersReducedMotion,
  RECOLOUR_MS,
  toLocal,
  type Rect,
} from "@/lib/chip-flight"
import { BLIND } from "@/lib/chips"
import { chipVars, type ChipColour } from "@/lib/chip-colour"
import styles from "./ChipDisc.module.css"

const DURATION = 650
const STAGGER = 90

interface Options {
  rootRef: RefObject<HTMLElement | null>
  votes: Record<string, string>
  voting: boolean
  roundKey: string
  payout: { userId: string; count: number }[]
  colourOf: (userId: string) => ChipColour
}

const rectOf = (el: Element): Rect => el.getBoundingClientRect()

function findSeat(root: HTMLElement, userId: string) {
  return [...root.querySelectorAll<HTMLElement>("[data-seat]")].find(
    (el) => el.dataset.seat === userId,
  )
}

export function useChipFlights({
  rootRef,
  votes,
  voting,
  roundKey,
  payout,
  colourOf,
}: Options) {
  const [settledKey, setSettledKey] = useState<string | null>(() =>
    voting ? null : roundKey,
  )
  const prevVoters = useRef<Set<string> | null>(null)
  const prevVoting = useRef(voting)
  const live = useRef(new Set<{ el: HTMLElement; anim: Animation }>())
  const votersKey = blindVoters(votes).join(",")

  const fly = (
    from: Element,
    to: Element,
    count: number,
    userId: string,
    delay: number,
  ) => {
    const root = rootRef.current
    if (!root || typeof root.animate !== "function") return []
    const start = toLocal(centreOf(rectOf(from)), rectOf(root), {
      x: root.clientLeft,
      y: root.clientTop,
    })
    const { dx, dy } = flightOffset(rectOf(from), rectOf(to))
    const colour = chipVars(colourOf(userId))
    return Array.from({ length: count }, (_, i) => {
      const el = document.createElement("span")
      el.className = `${styles.disc} ${styles.flyer}`
      el.appendChild(
        Object.assign(document.createElement("span"), {
          className: styles.value,
        }),
      )
      el.style.left = `${start.x}px`
      el.style.top = `${start.y}px`
      Object.entries(colour).forEach(([name, value]) =>
        el.style.setProperty(name, String(value)),
      )
      root.appendChild(el)
      const anim = el.animate(
        [
          { transform: "translate(0, 0) scale(0.8)", opacity: 0 },
          { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0.12 },
          {
            transform: `translate(${dx}px, ${dy}px) scale(0.9)`,
            opacity: 1,
            offset: 0.9,
          },
          { transform: `translate(${dx}px, ${dy}px) scale(0.9)`, opacity: 0 },
        ],
        {
          duration: DURATION,
          delay: delay + i * STAGGER,
          easing: "cubic-bezier(0.3, 0.7, 0.3, 1)",
          fill: "backwards",
        },
      )
      const entry = { el, anim }
      live.current.add(entry)
      const done = () => {
        el.remove()
        live.current.delete(entry)
      }
      return anim.finished.then(done, done)
    })
  }

  const flyVotes = useEffectEvent((added: string[]) => {
    const root = rootRef.current
    const pot = root?.querySelector("[data-chip-pot]")
    if (!root || !pot) return
    added.forEach((userId, i) => {
      const seat = findSeat(root, userId)
      if (seat) fly(seat, pot, BLIND, userId, i * 120)
    })
  })

  const flyPayout = useEffectEvent(() => {
    const root = rootRef.current
    const pot = root?.querySelector("[data-chip-pot]")
    const flights: Promise<void>[] = []
    if (root && pot && !prefersReducedMotion()) {
      payout.forEach(({ userId, count }, i) => {
        const seat = findSeat(root, userId)
        if (seat)
          flights.push(...fly(pot, seat, count, userId, RECOLOUR_MS + i * 120))
      })
    }
    Promise.all(flights).then(() => setSettledKey(roundKey))
  })

  useEffect(() => {
    const prev = prevVoters.current
    prevVoters.current = new Set(votersKey ? votersKey.split(",") : [])
    if (!voting || prefersReducedMotion()) return
    const added = newVoters(prev, votersKey ? votersKey.split(",") : [])
    if (added.length) flyVotes(added)
  }, [votersKey, voting])

  useEffect(() => {
    const was = prevVoting.current
    prevVoting.current = voting
    if (!voting && was) flyPayout()
  }, [voting])

  useEffect(() => {
    const running = live.current
    return () => {
      running.forEach(({ el, anim }) => {
        anim.cancel()
        el.remove()
      })
      running.clear()
    }
  }, [])

  return settledKey === roundKey
}
