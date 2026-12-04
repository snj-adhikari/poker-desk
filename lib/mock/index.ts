import type { Member, Space, Table, Ticket } from "@/lib/types"

export const ME = "sam"

export const AVATAR_STYLES = ["adventurer", "bottts", "fun-emoji", "lorelei"]

export const space: Space = {
  id: "space-1",
  name: "Harbour Squad",
  slug: "harbour-squad",
  unit: "hours",
  deck: ["1", "2", "3", "5", "8", "13", "21", "34", "?", "coffee"],
  createdBy: ME,
}

const people: Array<[string, string, Member["role"]]> = [
  ["sam", "Sam", "admin"],
  ["mia", "Mia", "admin"],
  ["theo", "Theo", "member"],
  ["ari", "Ari", "member"],
  ["jun", "Jun", "member"],
  ["lola", "Lola", "member"],
]

export const members: Member[] = people.map(([userId, name, role], i) => ({
  userId,
  spaceId: space.id,
  name,
  role,
  avatarSeed: `${userId}-seed`,
  avatarStyle: AVATAR_STYLES[i % AVATAR_STYLES.length],
}))

export const tables: Table[] = [
  {
    id: "sprint-42",
    spaceId: space.id,
    name: "Sprint 42 planning",
    kind: "poker",
    status: "open",
    visibility: "invite",
    dealerId: ME,
  },
]

export const tickets: Ticket[] = [
  {
    id: "t-101",
    tableId: "sprint-42",
    jiraKey: "PA-101",
    title: "Export trip history as CSV",
    order: 1,
  },
  {
    id: "t-102",
    tableId: "sprint-42",
    jiraKey: "PA-102",
    title: "Remember the last used deck per room",
    order: 2,
  },
  {
    id: "t-103",
    tableId: "sprint-42",
    jiraKey: "PA-103",
    title: "Show a join toast when a guest takes a seat",
    order: 3,
  },
]

/** Scripted votes for the other players, keyed by ticket then round number (last entry repeats). */
export const scriptedVotes: Record<string, Array<Record<string, string>>> = {
  "t-101": [
    { mia: "5", theo: "13", ari: "5", jun: "2", lola: "8" },
    { mia: "8", theo: "8", ari: "8", jun: "8", lola: "8" },
  ],
  "t-102": [{ mia: "3", theo: "3", ari: "2", jun: "3", lola: "3" }],
  "t-103": [
    { mia: "2", theo: "21", ari: "3", jun: "1", lola: "?" },
    { mia: "5", theo: "5", ari: "5", jun: "3", lola: "5" },
  ],
}

export const argueReasons: Record<string, string> = {
  mia: "We already have a CSV helper in the reports module.",
  theo: "It touches three services and needs a migration.",
  ari: "Mostly front end, the API exists.",
  jun: "Small if we skip the date filter for now.",
  lola: "Not sure how big the history table is.",
}

export const findSpace = (slug: string) =>
  slug === space.slug ? space : undefined

export const findTable = (id: string) => tables.find((t) => t.id === id)

export const demoTableHref = `/s/${space.slug}/t/${tables[0].id}` as const
