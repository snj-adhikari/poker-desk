# Poker Arena

Playful planning poker around an oval green felt table.

Use **See demo** in the navigation to try the public example table without
signing in. The shared link preview uses a static image of that table.

The planned Jira integration is read-only: connect a site and select a board
and sprint or backlog when creating a room, then estimate its tickets one at a
time with expandable details. Without Jira, use manually entered topics.
The Jira connection and ticket navigation are not yet implemented.

- Production: https://poker-desk-pi.vercel.app
- Design system: [design-system/](design-system/README.md), the [Design System artifact](https://claude.ai/artifact/DRsrhNRBmoWxZp8EvS5CLp) and the [canvas](https://claude.ai/artifact/6BFcAG61pys8t6zrLMYT4W); rendered at `/design-system` and published at https://poker-arena-design.pages.dev
- Coding standards: [.claude/skills/poker-arena-coding/SKILL.md](.claude/skills/poker-arena-coding/SKILL.md)

Social provider icons are from [Simple Icons](https://simpleicons.org/), under
CC0 1.0; provider names and marks remain their owners' trademarks.

## Develop

```sh
pnpm install
pnpm dev
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm e2e
```

Social sign-in uses the current approved host for its OAuth callback, keeping
the state cookie on the same origin. Register
`https://poker.notjustweb.com/api/auth/callback/google` alongside the existing
Vercel and local callbacks in the Google OAuth client. Configure equivalent
callback URLs for each other enabled provider. Preview deployments need their
own provider callback registration before social sign-in can work.
`BETTER_AUTH_URL`, when set, adds its host to the allowed hosts; it no longer
forces every login onto that host. `VERCEL_URL` and `VERCEL_BRANCH_URL` add the
current deployment and branch preview hosts.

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

Dealers can add optional details to manual tickets; players can expand those
details during a round. Apply the database migrations before deploying.

The guest browser test is skipped unless `GUEST_E2E_DATABASE_URL` points to a
fresh local database named `poker_guest_e2e`. Apply the migrations first and run
the app with `POSTGRES_URL` pointing to the same database. Never use a shared or
production database for this test.
