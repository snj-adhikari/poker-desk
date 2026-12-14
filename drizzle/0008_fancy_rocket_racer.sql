CREATE TYPE "public"."participant_role" AS ENUM('dev', 'qa');--> statement-breakpoint
CREATE TABLE "table_participant" (
	"table_id" text NOT NULL,
	"user_id" text NOT NULL,
	"table_role" "participant_role",
	CONSTRAINT "table_participant_table_id_user_id_pk" PRIMARY KEY("table_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "table_participant" ADD CONSTRAINT "table_participant_table_id_poker_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."poker_table"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "table_participant" ADD CONSTRAINT "table_participant_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;