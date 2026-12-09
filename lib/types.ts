export type Unit = "hours" | "points"
export type Role = "admin" | "member"

export interface Space {
  id: string
  name: string
  slug: string
  unit: Unit
  deck: string[]
  createdBy: string
}

export interface Member {
  userId: string
  spaceId: string
  name: string
  role: Role
  avatarSeed: string
  avatarStyle: string
}

export interface Table {
  id: string
  spaceId: string
  name: string
  kind: "poker" | "grooming"
  status: "open" | "closed"
  visibility: "invite" | "public"
  dealerId: string
}

export interface Ticket {
  id: string
  tableId: string
  jiraKey?: string
  title: string
  description?: string
  url?: string
  order: number
  finalEstimate?: string
}

export interface Round {
  id: string
  ticketId: string
  n: number
  status: "voting" | "revealed" | "arguing"
}

export interface Vote {
  roundId: string
  userId: string
  value: string
  confidence?: 1 | 2 | 3
}
