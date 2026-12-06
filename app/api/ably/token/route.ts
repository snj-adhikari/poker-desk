import type { NextRequest } from "next/server"

import { tableCapability } from "@/lib/realtime/channel"
import { ablyRest } from "@/lib/realtime/server"
import { getSession } from "@/lib/session"
import { getTable } from "@/lib/spaces/queries"

export async function GET(request: NextRequest) {
  const ably = ablyRest()
  if (!ably) return new Response("Realtime is not configured", { status: 503 })
  const session = await getSession()
  if (!session || session.user.isAnonymous)
    return new Response("Sign in first", { status: 401 })
  const { searchParams } = request.nextUrl
  const found = await getTable(
    searchParams.get("slug") ?? "",
    searchParams.get("tableId") ?? "",
    session.user.id,
  )
  if (!found) return new Response("Not found", { status: 404 })
  return Response.json(
    await ably.auth.createTokenRequest({
      clientId: session.user.id,
      capability: tableCapability(found.table.id),
    }),
  )
}
