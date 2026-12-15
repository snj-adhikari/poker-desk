import { and, eq, sql } from "drizzle-orm"
import { ticket, ticketFinalise } from "@/lib/db/schema"

export const unfinalisedTickets = (tableId: string) =>
  and(
    eq(ticket.tableId, tableId),
    sql`${ticket.id} not in (select ${ticketFinalise.ticketId} from ${ticketFinalise})`,
  )
