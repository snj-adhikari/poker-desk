import "server-only"

import type { Route } from "next"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

import { auth } from "@/lib/auth"

export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
)

export const getFreshSession = cache(async () =>
  auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  }),
)

export async function requireFreshUser(path: string) {
  const session = await getFreshSession()
  if (!session || session.user.isAnonymous) redirect(signInUrl(path))
  return session.user
}

export async function requireFreshTableUser(path: string) {
  const session = await getFreshSession()
  if (!session) redirect(signInUrl(path))
  return session.user
}

export async function requireUser(path: string) {
  const session = await getSession()
  if (!session || session.user.isAnonymous) redirect(signInUrl(path))
  return session.user
}

export async function requireTableUser(path: string) {
  const session = await getSession()
  if (!session) redirect(signInUrl(path))
  return session.user
}

export const signInUrl = (path: string) =>
  `/sign-in?callbackURL=${encodeURIComponent(path)}` as Route
