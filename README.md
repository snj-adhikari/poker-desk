# Poker Arena

Planning poker around an oval green felt table — minus the spreadsheet feel.

![Poker Arena's green felt planning-poker table](public/brand/social-preview.png)

[Play now](https://poker.notjustweb.com) · [Design system](https://poker-arena-design.pages.dev)

Spin up a table, drop in a ticket (or don't), and let everyone vote. Hit **See demo** in the nav to try it without signing in. Connect Jira if you want to pull real tickets from a board, sprint or backlog — otherwise manual topics and ticket-free voting work fine on their own.

## Links

- Production: https://poker.notjustweb.com (also https://poker-desk-pi.vercel.app)
- Design system: [design-system/](design-system/README.md) — lives at `/design-system`, published at https://poker-arena-design.pages.dev
- Coding standards: [.claude/skills/poker-arena-coding/SKILL.md](.claude/skills/poker-arena-coding/SKILL.md)

## Credits

- Avatars are drawn live by [DiceBear](https://www.dicebear.com). The [Adventurer](https://www.figma.com/community/file/1184595184137881796) style is by Lisa Wischofsky and [Fun Emoji](https://www.figma.com/community/file/968125295144990435) by Davis Uche, both under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## How it fits together

The pieces: a Next.js app on Vercel for the UI and API, Better Auth for sign-in, Supabase Postgres for storage, and Ably for the live table.

```mermaid
flowchart LR
  Browser["Browser<br/>room & voting UI"] -->|HTTP request/response| App["Next.js app<br/>on Vercel"]
  App -->|sign-in| Auth["Better Auth"]
  Auth --> Providers["Sign-in providers"]
  App -->|read/write| DB["Supabase Postgres"]
  App <-->|publish / subscribe| Ably["Ably realtime"]
  Design["Design system"] --> Pages["Cloudflare Pages"]
```

### How live voting syncs across people

Votes don't poll — the app saves to Postgres then broadcasts the change over Ably, so every open table updates at once.

```mermaid
sequenceDiagram
  actor P as Player
  actor O as Others at table
  participant App as Next.js API
  participant DB as Postgres
  participant Ably as Ably

  Note over P,O: everyone subscribed to the table channel
  P->>App: pick a card
  App->>DB: save vote (hidden)
  App->>Ably: publish "vote cast"
  Ably-->>O: card is in (value hidden)
  Ably-->>P: card is in

  Note over App: dealer reveals
  App->>DB: mark revealed
  App->>Ably: publish "revealed"
  Ably-->>P: show all votes
  Ably-->>O: show all votes
```

## Third-party services

- [Vercel](https://vercel.com) — hosting for the Next.js app
- [Supabase Postgres](https://supabase.com) — database
- [Ably](https://ably.com) — realtime table sync
- [Better Auth](https://www.better-auth.com) — authentication
- [Cloudflare Pages](https://pages.cloudflare.com) — design system hosting
- [Atlassian / Jira](https://developer.atlassian.com/cloud/jira) — optional ticket import
- [DiceBear](https://www.dicebear.com) — avatars
- [Simple Icons](https://simpleicons.org/) — social provider icons (CC0 1.0; marks remain their owners' trademarks)

## Getting started

You'll need **Node.js 24+**, **pnpm 10.17.1**, and a local **Postgres** database.

1. Copy the env template and fill it in (details below):
   ```sh
   cp .env.example .env.local
   ```
2. Install:
   ```sh
   pnpm install
   ```
3. Run migrations (points at `POSTGRES_URL_NON_POOLING` — make sure it's your dev DB):
   ```sh
   pnpm db:migrate
   ```
4. Start it up:
   ```sh
   pnpm dev
   ```
5. Open http://localhost:3000 — you're in.

### Environment variables — and where to get each one

These are the minimum for the app to run. Keep the real values out of Git.

**Database — `POSTGRES_URL` and `POSTGRES_URL_NON_POOLING`**

1. Create a project at [supabase.com](https://supabase.com) (or run any local Postgres).
2. In the dashboard: **Project Settings → Database → Connection string**.
3. `POSTGRES_URL` is the **pooled** connection (port 6543); `POSTGRES_URL_NON_POOLING` is the **direct** one (port 5432), used by migrations.

**Auth — `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`**

1. Generate a secret:
   ```sh
   openssl rand -base64 32
   ```
2. Set `BETTER_AUTH_URL` to `http://localhost:3000` for local dev.

**Realtime — `ABLY_API_KEY`**

1. Sign up at [ably.com](https://ably.com) and create an app.
2. **App → API Keys** → copy the full key (looks like `name:secret`). No key means no live table.

**Social sign-in (optional, per provider)** — e.g. Google:

1. In [Google Cloud Console](https://console.cloud.google.com) → **APIs & Services → Credentials → Create OAuth client ID** (Web application).
2. Add redirect URI `http://localhost:3000/api/auth/callback/google`.
3. Copy the client ID and secret into the two client vars for that provider.
4. Repeat for any other provider you enable.

**Jira import (optional) — `ATLASSIAN_JIRA_*` and `JIRA_TOKEN_ENCRYPTION_KEY`**

1. Create an OAuth 2.0 app at [developer.atlassian.com](https://developer.atlassian.com/console/myapps/).
2. Add read-only Jira scopes and the exact callback `http://localhost:3000/api/jira/callback` (the origin must match the app origin).
3. Set `ATLASSIAN_JIRA_REDIRECT_URI` to that callback. For the client ID/secret, you can reuse the shared `ATLASSIAN_CLIENT_ID` / `ATLASSIAN_CLIENT_SECRET` credentials if the same OAuth app covers Jira, or override with `ATLASSIAN_JIRA_CLIENT_ID` / `ATLASSIAN_JIRA_CLIENT_SECRET`.
4. Generate the encryption key:
   ```sh
   openssl rand -base64 32
   ```
   and set it as `JIRA_TOKEN_ENCRYPTION_KEY`.

Jira consent expires and needs reconnecting; no refresh token is stored.

**Jira import interface**

- Connect via OAuth popup (dealer-only, room-preparation only — enforced server-side)
- After connecting, smart defaults preselect site `driveau`, board `Marketplace Consumer board`, and ticket list `MC Backlog Grooming` when available; user can change freely
- Tickets load as cards showing key, title, status, assignee, and story points; click a card to select/deselect
- Select all / clear all / per-card remove (×); only selected tickets are imported
- Read-only Jira access — no writes to Jira

**Env vars**

- `ATLASSIAN_CLIENT_ID` / `ATLASSIAN_CLIENT_SECRET` — shared OAuth credentials used by the Jira flow
- `ATLASSIAN_JIRA_CLIENT_ID` / `ATLASSIAN_JIRA_CLIENT_SECRET` — optional Jira-specific overrides
- `ATLASSIAN_JIRA_REDIRECT_URI` — required; the exact OAuth callback URL registered with Atlassian
- `JIRA_TOKEN_ENCRYPTION_KEY` — required; AES-256-GCM key for sealing grant tokens at rest

**Design system additions** (`app/s/[slug]/t/[tableId]/JiraImport.module.css`)

- `.card` / `.cardSelected` — ticket card with transparent → accent border on selection
- `.keyChip` — monospace pill for Jira key (accent background)
- `.chip` — small site-name pill (surface-2 background, pill radius)
- `.selects` — `grid auto-fit minmax(160px,1fr)` row for site / board / ticket list selects

## Checks

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm format:check
pnpm build:design
pnpm e2e
```
