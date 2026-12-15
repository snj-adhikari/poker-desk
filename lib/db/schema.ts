import { relations, sql } from "drizzle-orm"
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core"

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID())
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull()
const userRef = (name: string) =>
  text(name).references(() => user.id, { onDelete: "set null" })

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  isAnonymous: boolean("is_anonymous").default(false).notNull(),
  avatarSeed: text("avatar_seed"),
  avatarStyle: text("avatar_style"),
  avatarOptions: jsonb("avatar_options"),
})

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
)

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("account_user_id_idx").on(t.userId),
    unique("account_provider_identity_unique").on(t.providerId, t.accountId),
  ],
)

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
)

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}))

export const estimateUnit = pgEnum("estimate_unit", ["hours", "points"])
export const memberRole = pgEnum("member_role", ["admin", "member"])
export const tableKind = pgEnum("table_kind", ["poker", "grooming"])
export const tableStatus = pgEnum("table_status", ["open", "closed"])
export const tableVisibility = pgEnum("table_visibility", ["invite", "public"])
export const roundStatus = pgEnum("round_status", [
  "voting",
  "revealed",
  "arguing",
])
export const jiraSourceKind = pgEnum("jira_source_kind", [
  "board",
  "sprint",
  "jql",
  "keys",
])
export const participantRole = pgEnum("participant_role", ["dev", "qa"])

export const space = pgTable("space", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  unit: estimateUnit("unit").notNull().default("points"),
  deck: jsonb("deck").$type<string[]>().notNull(),
  createdBy: userRef("created_by"),
  createdAt: createdAt(),
})

export const spaceMember = pgTable(
  "space_member",
  {
    spaceId: text("space_id")
      .notNull()
      .references(() => space.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull().default("member"),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.spaceId, t.userId] }),
    index("space_member_user_id_idx").on(t.userId),
  ],
)

export const invite = pgTable(
  "invite",
  {
    id: id(),
    spaceId: text("space_id")
      .notNull()
      .references(() => space.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    role: memberRole("role").notNull().default("member"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdBy: userRef("created_by"),
  },
  (t) => [
    index("invite_space_id_idx").on(t.spaceId),
    index("invite_email_idx").on(t.email),
  ],
)

export const pokerTable = pgTable(
  "poker_table",
  {
    id: id(),
    spaceId: text("space_id")
      .notNull()
      .references(() => space.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: tableKind("kind").notNull().default("poker"),
    status: tableStatus("status").notNull().default("open"),
    visibility: tableVisibility("visibility").notNull().default("invite"),
    shareTokenHash: text("share_token_hash").unique(),
    dealerId: userRef("dealer_id"),
    createdBy: userRef("created_by"),
    createdAt: createdAt(),
  },
  (t) => [index("poker_table_space_id_idx").on(t.spaceId)],
)

export const tableInvite = pgTable(
  "table_invite",
  {
    id: id(),
    tableId: text("table_id")
      .notNull()
      .references(() => pokerTable.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    email: text("email"),
    invitedBy: userRef("invited_by"),
    createdAt: createdAt(),
  },
  (t) => [
    index("table_invite_table_id_idx").on(t.tableId),
    index("table_invite_user_id_idx").on(t.userId),
    index("table_invite_email_idx").on(t.email),
    check(
      "table_invite_target_check",
      sql`${t.userId} is not null or ${t.email} is not null`,
    ),
  ],
)

export const ticket = pgTable(
  "ticket",
  {
    id: id(),
    tableId: text("table_id")
      .notNull()
      .references(() => pokerTable.id, { onDelete: "cascade" }),
    jiraKey: text("jira_key"),
    title: text("title").notNull(),
    description: text("description"),
    url: text("url"),
    order: integer("order").notNull(),
    finalEstimate: text("final_estimate"),
    writtenBackAt: timestamp("written_back_at", { withTimezone: true }),
  },
  (t) => [index("ticket_table_id_order_idx").on(t.tableId, t.order)],
)

export const round = pgTable(
  "round",
  {
    id: id(),
    ticketId: text("ticket_id").references(() => ticket.id, {
      onDelete: "cascade",
    }),
    tableId: text("table_id").references(() => pokerTable.id, {
      onDelete: "cascade",
    }),
    n: integer("n").notNull(),
    status: roundStatus("status").notNull().default("voting"),
    revealedAt: timestamp("revealed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    unique("round_ticket_id_n_unique").on(t.ticketId, t.n),
    unique("round_table_id_n_unique").on(t.tableId, t.n),
    check(
      "round_target_check",
      sql`(${t.ticketId} is null) <> (${t.tableId} is null)`,
    ),
  ],
)

export const vote = pgTable(
  "vote",
  {
    roundId: text("round_id")
      .notNull()
      .references(() => round.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    value: text("value").notNull(),
    confidence: smallint("confidence"),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.roundId, t.userId] }),
    check("vote_confidence_check", sql`${t.confidence} between 1 and 3`),
  ],
)

export const argument = pgTable(
  "argument",
  {
    id: id(),
    roundId: text("round_id")
      .notNull()
      .references(() => round.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("argument_round_id_idx").on(t.roundId)],
)

export const jiraGrant = pgTable(
  "jira_grant",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => session.id, { onDelete: "cascade" }),
    tableId: text("table_id")
      .notNull()
      .references(() => pokerTable.id, { onDelete: "cascade" }),
    sealed: text("sealed").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sessionId, t.tableId] }),
    index("jira_grant_expires_at_idx").on(t.expiresAt),
  ],
)

export const jiraConnection = pgTable("jira_connection", {
  spaceId: text("space_id")
    .primaryKey()
    .references(() => space.id, { onDelete: "cascade" }),
  cloudId: text("cloud_id").notNull(),
  siteUrl: text("site_url").notNull(),
  accessTokenEnc: text("access_token_enc").notNull(),
  refreshTokenEnc: text("refresh_token_enc").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  connectedBy: userRef("connected_by"),
})

export const tableSuit = pgTable(
  "table_suit",
  {
    tableId: text("table_id")
      .notNull()
      .references(() => pokerTable.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    suitIndex: smallint("suit_index").notNull(),
  },
  (t) => [primaryKey({ columns: [t.tableId, t.userId] })],
)

export const jiraSource = pgTable(
  "jira_source",
  {
    id: id(),
    spaceId: text("space_id")
      .notNull()
      .references(() => space.id, { onDelete: "cascade" }),
    kind: jiraSourceKind("kind").notNull(),
    ref: text("ref").notNull(),
    label: text("label").notNull(),
    estimateTarget: text("estimate_target").notNull(),
  },
  (t) => [index("jira_source_space_id_idx").on(t.spaceId)],
)

export const tableParticipant = pgTable(
  "table_participant",
  {
    tableId: text("table_id")
      .notNull()
      .references(() => pokerTable.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tableRole: participantRole("table_role"),
  },
  (t) => [primaryKey({ columns: [t.tableId, t.userId] })],
)

export const tableChipBalance = pgTable(
  "table_chip_balance",
  {
    tableId: text("table_id")
      .notNull()
      .references(() => pokerTable.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    balance: integer("balance").notNull().default(1000),
  },
  (t) => [primaryKey({ columns: [t.tableId, t.userId] })],
)

export const roundChipResult = pgTable("round_chip_result", {
  roundId: text("round_id")
    .primaryKey()
    .references(() => round.id, { onDelete: "cascade" }),
  pot: integer("pot").notNull(),
  refunded: boolean("refunded").notNull(),
  dealerTopUp: integer("dealer_top_up").notNull().default(0),
})

export const roundChipLedger = pgTable(
  "round_chip_ledger",
  {
    roundId: text("round_id")
      .notNull()
      .references(() => round.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    blind: integer("blind").notNull().default(0),
    winnings: integer("winnings").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.roundId, t.userId] })],
)

export const userChipProfile = pgTable("user_chip_profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  netChips: integer("net_chips").notNull().default(0),
  roundsPlayed: integer("rounds_played").notNull().default(0),
  roundsWon: integer("rounds_won").notNull().default(0),
})

export const roundArgue = pgTable(
  "round_argue",
  {
    roundId: text("round_id")
      .notNull()
      .references(() => round.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    value: text("value").notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.roundId, t.userId] })],
)

export const roundPenaltyVote = pgTable(
  "round_penalty_vote",
  {
    roundId: text("round_id")
      .notNull()
      .references(() => round.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    vote: text("vote").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.roundId, t.userId] }),
    check("round_penalty_vote_check", sql`${t.vote} in ('deduct', 'keep')`),
  ],
)

export const ticketFinalise = pgTable("ticket_finalise", {
  ticketId: text("ticket_id")
    .primaryKey()
    .references(() => ticket.id, { onDelete: "cascade" }),
  finalValue: text("final_value").notNull(),
  finalisedAt: timestamp("finalised_at", { withTimezone: true }).notNull(),
  finalisedBy: userRef("finalised_by"),
})

export const ticketBonusLedger = pgTable(
  "ticket_bonus_ledger",
  {
    ticketId: text("ticket_id")
      .notNull()
      .references(() => ticket.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bonus: integer("bonus").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.ticketId, t.userId] })],
)
