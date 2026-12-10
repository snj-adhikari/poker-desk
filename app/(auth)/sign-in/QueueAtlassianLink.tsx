"use client"

import { useEffect } from "react"
import { PENDING_LINK_KEY } from "@/lib/social-error"

export function QueueAtlassianLink() {
  useEffect(() => {
    sessionStorage.setItem(PENDING_LINK_KEY, `atlassian:${Date.now()}`)
  }, [])
  return null
}
