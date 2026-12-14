CREATE TABLE "round_chip_ledger" (
	"round_id" text NOT NULL,
	"user_id" text NOT NULL,
	"blind" integer DEFAULT 0 NOT NULL,
	"winnings" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "round_chip_ledger_round_id_user_id_pk" PRIMARY KEY("round_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "round_chip_result" (
	"round_id" text PRIMARY KEY NOT NULL,
	"pot" integer NOT NULL,
	"refunded" boolean NOT NULL,
	"dealer_top_up" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "table_chip_balance" (
	"table_id" text NOT NULL,
	"user_id" text NOT NULL,
	"balance" integer DEFAULT 1000 NOT NULL,
	CONSTRAINT "table_chip_balance_table_id_user_id_pk" PRIMARY KEY("table_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "user_chip_profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"net_chips" integer DEFAULT 0 NOT NULL,
	"rounds_played" integer DEFAULT 0 NOT NULL,
	"rounds_won" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "round_chip_ledger" ADD CONSTRAINT "round_chip_ledger_round_id_round_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."round"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round_chip_ledger" ADD CONSTRAINT "round_chip_ledger_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round_chip_result" ADD CONSTRAINT "round_chip_result_round_id_round_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."round"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_chip_balance" ADD CONSTRAINT "table_chip_balance_table_id_poker_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."poker_table"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_chip_balance" ADD CONSTRAINT "table_chip_balance_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_chip_profile" ADD CONSTRAINT "user_chip_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;