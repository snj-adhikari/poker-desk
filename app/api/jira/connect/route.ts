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
  const nonce = randomBytes(32).toString("base64url")
  const state = `${parsed.data.tableId}.${nonce}`
  const sealed = sealGrant(
    {
      userId: dealer.session.user.id,
      sessionId: dealer.session.session.id,
      slug: parsed.data.slug,
      tableId: parsed.data.tableId,
      accessToken: nonce,
      expiresAt: Date.now() + 10 * 60 * 1000,
    },
    config.encryptionKey,
    "state",
  )
  const response = NextResponse.redirect(authorizationUrl(config, state), 303)
  response.cookies.set(jiraStateCookie, sealed, {
    ...jiraCookieOptions,
    maxAge: 600,
  })
  response.headers.set("Cache-Control", "no-store")
  return response
}
