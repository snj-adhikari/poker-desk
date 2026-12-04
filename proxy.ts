import { NextResponse, type NextRequest } from "next/server"

import { auth } from "@/lib/auth"
import { demoTableHref } from "@/lib/mock"
import { getSpaceBySlug, getTable } from "@/lib/spaces/queries"

/** Auth and membership run here so a signed-out visit gets a real redirect and a non-member a real 404, which pages streamed under cacheComponents cannot send. */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  if (pathname === demoTableHref) return
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session || session.user.isAnonymous) {
    const url = new URL("/sign-in", request.url)
    url.searchParams.set("callbackURL", pathname + search)
    return NextResponse.redirect(url)
  }

  const [, slug, tableId] =
    pathname
      .match(/^\/s\/([^/]+)(?:\/t\/([^/]+))?/)
      ?.map((p) => (p === undefined ? p : decodeURIComponent(p))) ?? []
  if (!slug) return
  const visible = tableId
    ? await getTable(slug, tableId, session.user.id)
    : await getSpaceBySlug(slug, session.user.id)
  if (!visible)
    return NextResponse.rewrite(new URL("/_not-a-space", request.url), {
      status: 404,
    })
}

export const config = {
  matcher: ["/spaces", "/s/:slug", "/s/:slug/settings", "/s/:slug/t/:tableId"],
}
