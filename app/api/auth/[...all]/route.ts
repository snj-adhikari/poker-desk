import { toNextJsHandler } from "better-auth/next-js"
import { sql } from "drizzle-orm"

import { atlassianCallbackAuth, auth } from "@/lib/auth"
import { db } from "@/lib/db/client"
import { socialProvider } from "@/lib/social-error"

const normalHandler = toNextJsHandler(auth)
const atlassianHandler = toNextJsHandler(atlassianCallbackAuth)

function signInError(request: Request, error: string, provider?: string) {
  const url = new URL("/sign-in", request.url)
  url.searchParams.set("error", error)
  if (provider) url.searchParams.set("provider", provider)
  return Response.redirect(url)
}

function withProvider(request: Request, response: Response, provider?: string) {
  const location = response.headers.get("location")
  if (!provider || !location) return response
  const url = new URL(location, request.url)
  if (url.pathname !== "/sign-in" || url.searchParams.has("provider"))
    return response
  url.searchParams.set("provider", provider)
  const redirected = new Response(response.body, response)
  redirected.headers.set(
    "location",
    location.startsWith("/") ? `${url.pathname}${url.search}` : url.toString(),
  )
  return redirected
}

async function handle(request: Request) {
  const path = new URL(request.url).pathname
  const provider = socialProvider(
    path.match(/^\/api\/auth\/callback\/([^/]+)$/)?.[1],
  )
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
        if (response.status < 400)
          return withProvider(request, response, provider)
      }
    } catch {
      return signInError(request, "linking_unavailable", provider)
    }
    return signInError(request, "linking_unavailable", provider)
  }
  if (path === "/api/auth/link-social" && request.method === "POST") {
    const body = await request
      .clone()
      .json()
      .catch(() => null)
    if (body?.provider === "atlassian") {
      const session = await auth.api.getSession({
        headers: request.headers,
        query: { disableCookieCache: true },
      })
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
      if (response.status < 400)
        return withProvider(request, response, provider)
    } catch {
      return signInError(request, "internal_server_error", provider)
    }
    return signInError(request, "internal_server_error", provider)
  }
  return normalHandler.GET(request)
}

export const GET = handle
export const POST = handle
