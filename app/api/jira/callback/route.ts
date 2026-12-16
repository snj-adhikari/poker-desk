import { timingSafeEqual } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@/lib/auth"
import { openGrant } from "@/lib/jira/grant"
import { exchangeCode, JiraTokenError } from "@/lib/jira/oauth"
import {
  dealerForRequest,
  jiraConfig,
  jiraCookieOptions,
  jiraStateCookie,
} from "@/lib/jira/request"
import { saveGrant } from "@/lib/jira/store"

export async function GET(request: NextRequest) {
  let config
  try {
    config = jiraConfig()
  } catch {
    return NextResponse.json(
      { error: "Jira is not configured" },
      { status: 503 },
    )
  }
  const states = request.nextUrl.searchParams.getAll("state")
  const codes = request.nextUrl.searchParams.getAll("code")
  const match =
    states.length === 1
      ? /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/i.exec(states[0])
      : null
  const session = await auth.api.getSession({
    headers: request.headers,
    query: { disableCookieCache: true },
  })
  if (!match || !z.uuid().safeParse(match[1]).success || !session)
    return NextResponse.json(
      { error: "Invalid Jira connection" },
      { status: 400 },
    )
  const state = openGrant(
    request.cookies.get(jiraStateCookie)?.value ?? "",
    config.encryptionKey,
    session.session.id,
    match[1],
    Date.now(),
    "state",
  )
  if (
    !state ||
    state.userId !== session.user.id ||
    Buffer.byteLength(state.accessToken) !== Buffer.byteLength(match[2]) ||
    !timingSafeEqual(Buffer.from(state.accessToken), Buffer.from(match[2]))
  )
    return NextResponse.json(
      { error: "Invalid Jira connection" },
      { status: 400 },
    )
  const destination = new URL(
    `/s/${encodeURIComponent(state.slug)}/t/${state.tableId}`,
    config.redirectUri,
  )

  function failure(
    reason: "state" | "dealer" | "token" | "code" | "store",
    detail?: string,
  ) {
    destination.searchParams.set("jira", "error")
    destination.searchParams.set("reason", reason)
    if (detail) destination.searchParams.set("detail", detail)
    const response = NextResponse.redirect(destination, 303)
    response.cookies.set(jiraStateCookie, "", {
      ...jiraCookieOptions,
      maxAge: 0,
    })
    response.headers.set("Cache-Control", "no-store")
    return response
  }

  if (
    codes.length !== 1 ||
    !codes[0] ||
    !(await dealerForRequest(request, state.slug, state.tableId))
  )
    return failure("dealer")
  let token: { accessToken: string; expiresIn: number }
  try {
    token = await exchangeCode(config, codes[0])
  } catch (err) {
    return failure(
      "token",
      err instanceof JiraTokenError ? err.detail : undefined,
    )
  }
  if (!(await dealerForRequest(request, state.slug, state.tableId)))
    return failure("dealer")
  try {
    await saveGrant(
      {
        ...state,
        accessToken: token.accessToken,
        expiresAt: Date.now() + token.expiresIn * 1000,
      },
      config.encryptionKey,
    )
  } catch {
    return failure("store")
  }
  destination.searchParams.set("jira", "connected")
  const response = NextResponse.redirect(destination, 303)
  response.cookies.set(jiraStateCookie, "", {
    ...jiraCookieOptions,
    maxAge: 0,
  })
  response.headers.set("Cache-Control", "no-store")
  return response
}
