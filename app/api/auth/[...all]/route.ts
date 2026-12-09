import { toNextJsHandler } from "better-auth/next-js"
import { sql } from "drizzle-orm"

import { atlassianCallbackAuth, auth } from "@/lib/auth"
import { db } from "@/lib/db/client"

const normalHandler = toNextJsHandler(auth)
const atlassianHandler = toNextJsHandler(atlassianCallbackAuth)

async function handle(request: Request) {
  const path = new URL(request.url).pathname
  if (path === "/api/auth/callback/atlassian") {
    try {
      const result = await db.execute<{ ready: boolean }>(sql`
        SELECT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = 'public.account'::regclass
            AND conname = 'account_provider_identity_unique'
            AND contype = 'u'
            AND convalidated
            AND conkey = ARRAY[
              (SELECT attnum FROM pg_attribute WHERE attrelid = 'public.account'::regclass AND attname = 'provider_id'),
              (SELECT attnum FROM pg_attribute WHERE attrelid = 'public.account'::regclass AND attname = 'account_id')
            ]::smallint[]
        ) AS ready
      `)
      if (result[0]?.ready) {
        const response = await atlassianHandler.GET(request)
        if (response.status < 400) return response
      }
    } catch {
      return Response.redirect(
        new URL("/sign-in?error=linking_unavailable", request.url),
      )
    }
    return Response.redirect(
      new URL("/sign-in?error=linking_unavailable", request.url),
    )
  }
  if (path === "/api/auth/link-social" && request.method === "POST") {
    const body = await request
      .clone()
      .json()
      .catch(() => null)
    if (body?.provider === "atlassian") {
      const session = await auth.api.getSession({ headers: request.headers })
      if (!session || session.user.isAnonymous) {
        return Response.json(
          { message: "Sign in before connecting Atlassian." },
          { status: 403 },
        )
      }
    }
  }
  if (path.startsWith("/api/auth/callback/")) {
    try {
      const response = await normalHandler.GET(request)
      if (response.status < 400) return response
    } catch {
      return Response.redirect(
        new URL("/sign-in?error=internal_server_error", request.url),
      )
    }
    return Response.redirect(
      new URL("/sign-in?error=internal_server_error", request.url),
    )
  }
  return normalHandler.GET(request)
}

export const GET = handle
export const POST = handle
