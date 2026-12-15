CREATE TABLE "round_argue" (
	"round_id" text NOT NULL,
	"user_id" text NOT NULL,
	"value" text NOT NULL,
	"closed_at" timestamp with time zone,
	CONSTRAINT "round_argue_round_id_user_id_pk" PRIMARY KEY("round_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "round_penalty_vote" (
	"round_id" text NOT NULL,
	"user_id" text NOT NULL,
	"vote" text NOT NULL,
	CONSTRAINT "round_penalty_vote_round_id_user_id_pk" PRIMARY KEY("round_id","user_id"),
	CONSTRAINT "round_penalty_vote_check" CHECK ("round_penalty_vote"."vote" in ('deduct', 'keep'))
);
--> statement-breakpoint
CREATE TABLE "ticket_bonus_ledger" (
	"ticket_id" text NOT NULL,
	"user_id" text NOT NULL,
	"bonus" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "ticket_bonus_ledger_ticket_id_user_id_pk" PRIMARY KEY("ticket_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "ticket_finalise" (
	"ticket_id" text PRIMARY KEY NOT NULL,
	"final_value" text NOT NULL,
	"finalised_at" timestamp with time zone NOT NULL,
	"finalised_by" text
);
--> statement-breakpoint
ALTER TABLE "round_argue" ADD CONSTRAINT "round_argue_round_id_round_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."round"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round_argue" ADD CONSTRAINT "round_argue_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round_penalty_vote" ADD CONSTRAINT "round_penalty_vote_round_id_round_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."round"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round_penalty_vote" ADD CONSTRAINT "round_penalty_vote_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_bonus_ledger" ADD CONSTRAINT "ticket_bonus_ledger_ticket_id_ticket_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."ticket"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_bonus_ledger" ADD CONSTRAINT "ticket_bonus_ledger_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_finalise" ADD CONSTRAINT "ticket_finalise_ticket_id_ticket_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."ticket"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_finalise" ADD CONSTRAINT "ticket_finalise_finalised_by_user_id_fk" FOREIGN KEY ("finalised_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;