CREATE TABLE "certificates" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"source_key" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"line" text,
	"emailed_at" timestamp with time zone,
	"viewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "certificates_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "certificates_source_kind_idx" ON "certificates" USING btree ("source_key","kind");