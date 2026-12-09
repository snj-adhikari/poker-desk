ALTER TABLE "round" ALTER COLUMN "ticket_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "round" ADD COLUMN "table_id" text;--> statement-breakpoint
ALTER TABLE "round" ADD CONSTRAINT "round_table_id_poker_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."poker_table"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round" ADD CONSTRAINT "round_table_id_n_unique" UNIQUE("table_id","n");--> statement-breakpoint
ALTER TABLE "round" ADD CONSTRAINT "round_target_check" CHECK (("round"."ticket_id" is null) <> ("round"."table_id" is null));