CREATE TABLE "jira_grant" (
	"session_id" text NOT NULL,
	"table_id" text NOT NULL,
	"sealed" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "jira_grant_session_id_table_id_pk" PRIMARY KEY("session_id","table_id")
);
--> statement-breakpoint
ALTER TABLE "jira_grant" ADD CONSTRAINT "jira_grant_session_id_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jira_grant" ADD CONSTRAINT "jira_grant_table_id_poker_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."poker_table"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "jira_grant_expires_at_idx" ON "jira_grant" USING btree ("expires_at");
