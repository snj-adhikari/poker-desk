# Poker Arena

Playful planning poker around an oval green felt table.

![Poker Arena's green felt planning-poker table](public/brand/social-preview.png)

[Play Poker Arena](https://poker.notjustweb.com) ·
[Explore the design system](https://poker-arena-design.pages.dev)

Use **See demo** in the navigation to try the public example table without
signing in. The shared link preview uses a static image of that table.

The dealer can optionally connect Jira, select a site and board, and import
selected tickets from the board, a sprint or backlog. Estimate one ticket at a
time, or use manual topics or ticket-free voting without connecting Jira.

- Production: https://poker.notjustweb.com (also https://poker-desk-pi.vercel.app)
- Design system: [design-system/](design-system/README.md), the [Design System artifact](https://claude.ai/artifact/DRsrhNRBmoWxZp8EvS5CLp) and the [canvas](https://claude.ai/artifact/6BFcAG61pys8t6zrLMYT4W); rendered at `/design-system` and published at https://poker-arena-design.pages.dev
- Coding standards: [.claude/skills/poker-arena-coding/SKILL.md](.claude/skills/poker-arena-coding/SKILL.md)

Social provider icons are from [Simple Icons](https://simpleicons.org/), under
CC0 1.0; provider names and marks remain their owners' trademarks.
The homepage shows room actions for everyone, social sign-in for visitors, and
a personalised welcome for signed-in accounts. The design system previews both.

## How it fits together

```mermaid
flowchart LR
  Browser["Browser: room and voting UI"] --> App["Next.js app on Vercel"]
  App --> Auth["Better Auth"]
  Auth --> Providers["Configured sign-in providers"]
  App --> DB["Supabase Postgres"]
  App --> Ably["Ably realtime"]
  Design["Design system preview"] --> Pages["Cloudflare Pages"]
```

Jira import uses separate read-only Atlassian consent; it does not invite
participants or write estimates back to Jira.

## Local setup

Use Node.js 24 or newer and pnpm 10.17.1. Create a Postgres database for
development, then configure the variables in `.env.local` using `.env.example`
as a list of names. Set `POSTGRES_URL` to the pooled connection and
`POSTGRES_URL_NON_POOLING` to the direct connection used by migrations. Set
`BETTER_AUTH_SECRET` to a strong unique secret and `BETTER_AUTH_URL` to
`http://localhost:3000`. Add the full Ably API key as `ABLY_API_KEY` for live
realtime; without it, realtime does not work. The server and browser use Ably's
server and device SDKs respectively, including on monthly active user pricing.
Set both client variables for each social provider you want to enable. Keep real
values out of Git and shared documentation.

For Jira import, configure `ATLASSIAN_JIRA_CLIENT_ID`,
`ATLASSIAN_JIRA_CLIENT_SECRET`, `ATLASSIAN_JIRA_REDIRECT_URI` and
`JIRA_TOKEN_ENCRYPTION_KEY`. The key must be a randomly generated, base64-encoded
32-byte key. Register the exact `/api/jira/callback` URL and the requested
read-only Jira scopes in the Atlassian OAuth app. The callback origin must match
the app origin being used; configure each environment accordingly. Jira consent
expires and requires reconnection; no refresh token is stored.

```sh
cp .env.example .env.local
pnpm install
pnpm db:migrate
pnpm dev
```

Open http://localhost:3000. Apply migrations only to the intended database;
`pnpm db:migrate` uses `POSTGRES_URL_NON_POOLING`.

## Checks

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm format:check
pnpm build:design
pnpm e2e
```

## Deployment

The app deploys from `main` to Vercel. Configure the database, Better Auth,
Ably and enabled provider variables in the Vercel project for each environment;
register each deployed origin's OAuth callback with its provider. Apply any
required database migrations to the intended database before deploying code
that depends on them, and verify the resulting deployment and login flows.
Never put credentials in the repository.

The design system is deployed separately on Cloudflare Pages: connect `main`,
run `pnpm build:design`, and publish `out-design`. The app's `/design-system`
route is intentionally unavailable in Vercel production.

Social sign-in uses the current approved host for its OAuth callback, keeping
the state cookie on the same origin. Register
`https://poker.notjustweb.com/api/auth/callback/google` alongside the existing
Vercel and local callbacks in the Google OAuth client. Configure equivalent
callback URLs for each other enabled provider. Preview deployments need their
own provider callback registration before social sign-in can work.
`BETTER_AUTH_URL`, when set, adds its host to the allowed hosts; it no longer
forces every login onto that host. `VERCEL_URL` and `VERCEL_BRANCH_URL` add the
current deployment and branch preview hosts.

If Atlassian reports that an account is not linked, sign in with the existing
method and connect Atlassian from `/me`. Both accounts must use the same email;
an Atlassian identity already attached to another user cannot be moved this way.
This only connects sign-in, not Jira access.

Apply database migrations before enabling Atlassian sign-in. Migration 0003
enforces unique provider identities and fails if duplicates already exist;
investigate duplicates before migrating rather than deleting accounts blindly.
Atlassian callbacks fail closed until the constraint is present. To run the
optional concurrency test, migrate a dedicated local PostgreSQL database named
`poker_auth_test` and set `AUTH_E2E_DATABASE_URL` to its `127.0.0.1` URL. Never
use a shared or production database.

Visitors can create a table without signing in and act as its dealer. The guest
dealer must keep the same browser session to return, or sign in to keep their
table. Public tables can be shared by their dealer. Creating a new link replaces the
previous one; visitors can join with a 2–24 character display name without
becoming space members. Keep links private: anyone with one can enter its table.
Rotating a link blocks subsequent table requests immediately; existing realtime
connections may remain active briefly until their short-lived token expires.

Signed-in users can choose an avatar style and re-roll it on `/me`; saving
stores the selection on their account. This picker does not edit individual
DiceBear options, and saving clears previously stored custom options. Table
views use saved avatars for people loaded from the database, but avatar changes
are not broadcast live: other viewers may need to refresh. Presence-only
people may show an initial until their profile is loaded. Guest-to-account
linking retains its existing behavior of copying the guest avatar to the account.

Players can pick a card without a ticket to start an open estimate. Votes stay
hidden until the dealer reveals them; picking a card after a ticket-free reveal
starts a new estimate. The dealer can clear votes or start a ticket when needed.
Manual ticket entry is optional and can be expanded from the table. Jira import
requires separate consent even if Atlassian sign-in is connected. Imported
tickets are snapshots, and the dealer can advance through them in order without
wrapping at the end.

Dealers can add optional details to manual tickets; players can expand those
details during a round. Apply the database migrations before deploying.

The guest browser test is skipped unless `GUEST_E2E_DATABASE_URL` points to a
fresh local database named `poker_guest_e2e`. Apply the migrations first and run
the app with `POSTGRES_URL` pointing to the same database. Never use a shared or
production database for this test.
