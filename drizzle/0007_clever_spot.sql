CREATE TABLE "table_suit" (
	"table_id" text NOT NULL,
	"user_id" text NOT NULL,
	"suit_index" smallint NOT NULL,
	CONSTRAINT "table_suit_table_id_user_id_pk" PRIMARY KEY("table_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "table_suit" ADD CONSTRAINT "table_suit_table_id_poker_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."poker_table"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_suit" ADD CONSTRAINT "table_suit_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;