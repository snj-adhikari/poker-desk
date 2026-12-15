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
- After connecting, smart defaults preselect site `driveau`, board `Marketplace Consumer board`, and ticket list `MC Tech Grooming` when available; user can change freely
- Only Story, Task and Bug issues are listed; subtasks (Dev, QA, Defect, any Jira subtask type) are never listed or imported on their own and appear read-only in a collapsed "Show N subtasks" disclosure under their parent
- Tickets load as cards showing the key (a link to Jira, opens in a new tab), title, a plain-text description preview (first 160 characters, Jira rich text flattened to text), status, assignee, and story points; click a card to select/deselect; selecting a parent imports only the parent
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

## Account menu

- Signed-in users see only their avatar at the far right of the nav bar; clicking it opens a dropdown with their display name, Spaces, Me and Sign out
- Signed-out visitors see Sign in and Sign up buttons at the far right instead
- Menu is keyboard accessible: `aria-expanded` / `aria-haspopup` on the trigger, closes on Escape (focus returns to trigger) and on outside click
- Display name is editable on the Me page (1–40 chars, trimmed, persisted to the database via server action, reflected in the nav on next load)
- The Atlassian sign-in section on the Me page shows a Connected button (disabled) once linked

## Player suits

- 12 designs — 4 suits (hearts, diamonds, clubs, spades) × 3 colour variants — assigned at random when a player first joins a table
- Assignment is per room: the same user may get a different suit in a different table; it is stored in `table_suit` (Postgres) so it stays fixed on reconnect and across rounds
- Up to 10 players guaranteed unique within a table; past 10, a random repeat is picked
- Players can change their own suit via the seat picker (shows all 12 designs; designs already taken by others in the room are disabled)
- Any change is broadcast over Ably so every open client updates immediately
- Suit colours drive the card back via `--card-back` / `--card-back-dot` CSS custom properties; the suit symbol appears in the top-left corner of face-up art cards (J, Q, K, special named)
- Pip cards (Ace, 2–10) use a 3-row CSS grid — rank top / art middle / hours label bottom — so no element overlaps
- Key components: `lib/player-suit.ts` (palettes, `pickNewSuits`, `suitFromIndex`), `lib/tables/suits.ts` (DB assign/update), `components/ui/PlayingCard.tsx` + `PlayingCard.module.css`

<<<<<<< Updated upstream

## Reveal stats and roles

On reveal, the stats panel shows the overall max and min numeric votes alongside mean, median, spread, and consensus.

Players can optionally set a Dev or QA role for each table they join; they are prompted once on join and can change it later. Players with no role count in the overall stats but not in any role breakdown.

When at least one player in a role has cast a numeric vote, the reveal panel shows a per-role max/min block (Dev max/min and QA max/min independently). Votes using non-numeric cards (`?`, `coffee`, `skip`) are excluded from all max/min calculations.

- Stats logic: `lib/table.ts` — `summarise` (overall) and `summariseByRole` (per role)
- Role persistence: `lib/tables/actions.ts` — `setParticipantRole`; `lib/tables/queries.ts` — hydrated in `getTablePlay`
- UI: `app/s/[slug]/t/[tableId]/LiveTable.tsx` (role prompt + stats panel), `components/ui/Seat.tsx` (role tag beside name)
- Schema: `table_participant` table with `participant_role` enum (`dev`, `qa`)
  \=======

## Chips

Every player starts with **1,000 chips** when they first join a table (stored per table per player in `table_chip_balance`).

Each round costs a **blind of 2 chips** from every voter, pooled into a pot. On reveal:

- Votes are grouped by role: **Dev** players compare against the Dev average, **QA** players against the QA average, players with **no role** against the overall average.
- The player(s) with the smallest distance from their group average win the whole pot.
- If everyone is equally close (all votes identical, or all equidistant), no one wins and blinds are refunded.
- Ties split the pot: each winner receives `Math.ceil(pot / winners)` chips. When the pot doesn't divide evenly, a **dealer pool** tops up each winner to their full share and absorbs the remainder.

Chip balances are displayed as a plain number beside each seat for PR A. Visual chip stacks (denomination-coloured discs) land in PR B.

A **role prompt** appears on first join; players can choose Dev, QA, or skip (no-role group uses the overall average). The role is per-table.

**Profile wallet** (logged-in users only): each reveal updates `user_chip_profile` with lifetime net chips, rounds played, and rounds won. The Me page shows a Chips card with these stats. Each table starts at 1,000 chips; `netChips` is the signed lifetime sum across all tables and all rounds (floored at 0 for display). Anonymous guests do not get a profile row.

Each table has a **notional dealer pool** (not a stored balance) that tops up fractional winner splits and receives penalty chips.

Key files:

- Logic: `lib/chips.ts` — `computeChipResult`, `chipDenominations`, `profileDeltas`
- Schema: `lib/db/schema.ts` — `tableChipBalance`, `roundChipResult`, `roundChipLedger`, `userChipProfile`, `tableParticipant`
- Actions: `lib/tables/actions.ts` — `castVote` (blind deduction), `revealRound` (chip distribution + profile wallet, idempotent), `setParticipantRole`
- UI: `app/s/[slug]/t/[tableId]/LiveTable.tsx`, `components/ui/Seat.tsx`
- Profile: `app/me/page.tsx` — `ChipsCard`
- Tests: `lib/chips.test.ts`

> > > > > > > Stashed changes

## Results, argue, and chip bonuses

After reveal, `ResultsPopup` replaces the raw stats panel and shows overall mean/median/spread/agreement, per-role max/min, any argued point overrides, and bonus chip awards once a ticket is finalised.

**Agree banner** — when every numeric vote sits within one deck step, a consensus banner appears above the deck.

**Argue phase** — the dealer clicks Argue to open a re-vote phase (`status = "arguing"`). Every player gets `ArguePopup`: they can pick a new card from the full deck, enter custom hours (hours tables only), or Stay. A changed vote replaces their revealed vote for that round; both original and revised are stored. The dealer closes the phase, locking all submissions; late changes after close are rejected. Calculations (winner, bonuses) use the final votes after close.

**Finalise** — the dealer clicks Finalise to record the agreed estimate on `ticket_finalise` and compute chip bonuses idempotently. Bonuses (`BONUS_EXACT = 10`, `BONUS_NEAR = 5`, `BONUS_ARGUED_HIGH = 5`) are recorded in `ticket_bonus_ledger`. Balance updates wire in after the chip-balance tables (from the chips PR) are rebased in.

**Penalty vote** — after reveal, every player except the dealer and the lowest voter can vote Deduct or Keep. Penalty applies only on unanimous Deduct; ties for lowest skip the popup. The idempotent vote is stored in `round_penalty_vote`.

- Pure bonus/agreement logic: `lib/chips-results.ts` — `computeBonuses`, `detectAgreement`, `findLowestVoter`
- Server actions: `lib/tables/actions.ts` — `submitArgue`, `closeArgue`, `finaliseTicket`, `submitPenaltyVote`
- UI: `components/ui/ArguePopup.tsx`, `components/ui/ResultsPopup.tsx`
- Schema: `round_argue`, `round_penalty_vote`, `ticket_finalise`, `ticket_bonus_ledger`

## Room chat and the Dealer bot

- Each table has its own Ably channel, `chat:<tableId>`; other rooms never receive its messages
- Players can only subscribe and read history. Sending goes through the `sendChatMessage` server action, which checks the sender can join that table (space member, share link or guest dealer), then publishes. Clients cannot publish to the channel
- Messages are trimmed, stripped of control characters and cut to 500 characters, and rendered as plain text (no HTML)
- Rate limit: 1 message per second per user, kept in server memory per instance, so it is a basic guard rather than a hard cap
- The last 50 messages load on join through Ably history. There is no database table, so no migration. Turn on **Persist all messages** for the `chat` namespace in the Ably dashboard (**Settings → Channel rules**), otherwise history only reaches back a couple of minutes
- The panel is a floating dock: collapsed it shows an unread badge, open it auto-scrolls and sends on Enter. Own messages sit on the right
- The Dealer is a labelled bot sender that posts round events: new round, cards revealed (max and min), votes cleared, argue started, round agreed
- Post a Dealer line from server code with `publishBotMessage(tableId, event)` from `lib/chat/bot.ts`. `BotEvent` is a typed union in `lib/chat/format.ts`; `chipsWon` and `penaltyVote` are already formatted and ready for the chips work to call. A new event type needs one `case` in `formatBotEvent`
- Key files: `lib/chat/` (message rules, rate limit, bot), `components/ui/ChatPanel.tsx`, `app/s/[slug]/t/[tableId]/useTableChat.ts`

## Checks

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm format:check
pnpm build:design
pnpm e2e
```
