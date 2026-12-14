import { randomBytes } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { authorizationUrl, sealGrant } from "@/lib/jira/grant"
import {
  dealerForRequest,
  jiraConfig,
  jiraCookieOptions,
  jiraStateCookie,
} from "@/lib/jira/request"

function buildState(
  dealer: Awaited<ReturnType<typeof dealerForRequest>>,
  config: ReturnType<typeof jiraConfig>,
  slug: string,
  tableId: string,
) {
  if (!dealer) return null
  const nonce = randomBytes(32).toString("base64url")
  const state = `${tableId}.${nonce}`
  const sealed = sealGrant(
    {
      userId: dealer.session.user.id,
      sessionId: dealer.session.session.id,
      slug,
      tableId,
      accessToken: nonce,
      expiresAt: Date.now() + 10 * 60 * 1000,
    },
    config.encryptionKey,
    "state",
  )
  return { state, sealed }
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const parsed = z
    .object({ slug: z.string().min(1).max(100), tableId: z.uuid() })
    .safeParse({ slug: params.get("slug"), tableId: params.get("tableId") })
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid table" }, { status: 400 })
  const { slug, tableId } = parsed.data

  function popupError(reason: string) {
    const dest = new URL(
      `/s/${encodeURIComponent(slug)}/t/${tableId}`,
      request.nextUrl.origin,
    )
    dest.searchParams.set("jira", "error")
    dest.searchParams.set("reason", reason)
    return NextResponse.redirect(dest, 303)
  }

  let config
  try {
    config = jiraConfig()
  } catch {
    return popupError("config")
  }
  const dealer = await dealerForRequest(request, slug, tableId)
  if (!dealer) return popupError("dealer")
  const built = buildState(dealer, config, slug, tableId)!
  const response = NextResponse.redirect(
    authorizationUrl(config, built.state),
    303,
  )
  response.cookies.set(jiraStateCookie, built.sealed, {
    ...jiraCookieOptions,
    maxAge: 600,
  })
  response.headers.set("Cache-Control", "no-store")
  return response
}

export async function POST(request: NextRequest) {
  let config
  try {
    config = jiraConfig()
  } catch {
    return NextResponse.json(
      { error: "Jira is not configured" },
      { status: 503 },
    )
  }
  if (request.headers.get("origin") !== new URL(config.redirectUri).origin)
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 })
  const form = await request.formData()
  const parsed = z
    .object({ slug: z.string().min(1).max(100), tableId: z.uuid() })
    .safeParse({ slug: form.get("slug"), tableId: form.get("tableId") })
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid table" }, { status: 400 })
  const dealer = await dealerForRequest(
    request,
    parsed.data.slug,
    parsed.data.tableId,
  )
  if (!dealer)
    return NextResponse.json(
      { error: "Only the dealer can connect Jira" },
      { status: 403 },
    )
  const built = buildState(
    dealer,
    config,
    parsed.data.slug,
    parsed.data.tableId,
  )!
  const response = NextResponse.redirect(
    authorizationUrl(config, built.state),
    303,
  )
  response.cookies.set(jiraStateCookie, built.sealed, {
    ...jiraCookieOptions,
    maxAge: 600,
  })
  response.headers.set("Cache-Control", "no-store")
  return response
}
