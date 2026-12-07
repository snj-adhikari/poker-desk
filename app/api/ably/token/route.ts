import type { NextRequest } from "next/server"

import { tableCapability } from "@/lib/realtime/channel"
import { ablyRest } from "@/lib/realtime/server"
import { getSession } from "@/lib/session"
import { canJoinTable, shareCookieName } from "@/lib/tables/access"

export async function GET(request: NextRequest) {
  const ably = ablyRest()
  if (!ably) return new Response("Realtime is not configured", { status: 503 })
  const session = await getSession()
  if (!session) return new Response("Sign in first", { status: 401 })
  const { searchParams } = request.nextUrl
  const tableId = searchParams.get("tableId") ?? ""
  const found = await canJoinTable(
    searchParams.get("slug") ?? "",
    tableId,
    session.user,
    request.cookies.get(shareCookieName(tableId))?.value,
  )
  if (!found) return new Response("Not found", { status: 404 })
  return Response.json(
    await ably.auth.createTokenRequest({
      clientId: session.user.id,
      capability: tableCapability(found.table.id),
      ...(found.isSpaceMember ? {} : { ttl: 60_000 }),
    }),
  )
}
