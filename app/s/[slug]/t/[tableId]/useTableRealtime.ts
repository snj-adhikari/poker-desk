"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import {
  awayTimer,
  CHANGED,
  presentMembers,
  tableChannel,
  type Present,
} from "@/lib/realtime/channel"

type Options = {
  enabled: boolean
  slug: string
  tableId: string
  name: string
  seed: string
}

export function useTableRealtime({
  enabled,
  slug,
  tableId,
  name,
  seed,
}: Options) {
  const router = useRouter()
  const [present, setPresent] = useState<Present[]>([])

  useEffect(() => {
    if (!enabled) return
    const authUrl = new URL("/api/ably/token", location.href)
    authUrl.search = new URLSearchParams({ slug, tableId }).toString()
    let closed = false
    let close = () => {}

    ;(async () => {
      const probe = await fetch(authUrl).catch(() => null)
      if (!probe?.ok || closed) return
      const { createClient } = await import("@ably/pubsub-device")
      if (closed) return
      let first: unknown = await probe.json().catch(() => null)
      const client = createClient({
        authCallback: (_params, done) => {
          if (first) {
            const token = first
            first = null
            return done(null, token as Parameters<typeof done>[1])
          }
          fetch(authUrl)
            .then((response) => {
              if (!response.ok) throw new Error(`Token ${response.status}`)
              return response.json()
            })
            .then(
              (token) => done(null, token),
              (error) => done(error, null),
            )
        },
      })
      const channel = client.channels.get(tableChannel(tableId))
      let refreshTimer: ReturnType<typeof setTimeout> | undefined
      const away = awayTimer((away) =>
        channel.presence.update({ name, seed, away }).catch(() => {}),
      )
      const onVisibility = () =>
        document.hidden ? away.hidden() : away.visible()
      const sync = async () =>
        setPresent(presentMembers(await channel.presence.get()))

      close = () => {
        clearTimeout(refreshTimer)
        away.stop()
        document.removeEventListener("visibilitychange", onVisibility)
        client.close()
      }

      const scheduleRefresh = () => {
        clearTimeout(refreshTimer)
        refreshTimer = setTimeout(() => router.refresh(), 250)
      }
      channel.on("attached", ({ resumed }) => {
        if (!resumed) scheduleRefresh()
      })
      channel.subscribe(CHANGED, scheduleRefresh)
      channel.presence.subscribe(() => sync().catch(() => {}))
      document.addEventListener("visibilitychange", onVisibility)
      await channel.presence.enter({ name, seed, away: false })
      onVisibility()
    })().catch((error) => console.warn("Realtime unavailable", error))

    return () => {
      closed = true
      close()
    }
  }, [enabled, slug, tableId, name, seed, router])

  return present
}
