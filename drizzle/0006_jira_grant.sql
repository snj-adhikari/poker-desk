CREATE TABLE "jira_grant" (
	"session_id" text NOT NULL,
	"table_id" text NOT NULL,
	"sealed" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "jira_grant_pkey" PRIMARY KEY("session_id","table_id")
);
