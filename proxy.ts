import { NextResponse, type NextRequest } from "next/server"

import { auth } from "@/lib/auth"
import { findInvite } from "@/lib/invites/queries"
import { inviteState } from "@/lib/invites/token"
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

  const notFound = () =>
    NextResponse.rewrite(new URL("/_not-a-space", request.url), {
      status: 404,
    })

  const token = pathname.match(/^\/invite\/([^/]+)$/)?.[1]
  if (token) {
    const found = await findInvite(decodeURIComponent(token))
    if (!found) return notFound()
    if (await getSpaceBySlug(found.slug, session.user.id))
      return NextResponse.redirect(new URL(`/s/${found.slug}`, request.url))
    if (inviteState(found) !== "valid") return notFound()
    return
  }

  const [, slug, tableId] =
    pathname
      .match(/^\/s\/([^/]+)(?:\/t\/([^/]+))?/)
      ?.map((p) => (p === undefined ? p : decodeURIComponent(p))) ?? []
  if (!slug) return
  const visible = tableId
    ? await getTable(slug, tableId, session.user.id)
    : await getSpaceBySlug(slug, session.user.id)
  if (!visible) return notFound()
}

export const config = {
  matcher: [
    "/spaces",
    "/s/:slug",
    "/s/:slug/settings",
    "/s/:slug/t/:tableId",
    "/invite/:token",
  ],
}
