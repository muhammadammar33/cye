CREATE TABLE "email_outbox" (
	"id" serial PRIMARY KEY NOT NULL,
	"batch_id" text NOT NULL,
	"kind" text NOT NULL,
	"label" text NOT NULL,
	"recipient" text NOT NULL,
	"cc" jsonb,
	"subject" text NOT NULL,
	"html" text NOT NULL,
	"reply_to" text,
	"pass_ids" jsonb,
	"confirm_submission_id" integer,
	"status" text DEFAULT 'pending' NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "email_outbox_status_idx" ON "email_outbox" USING btree ("status");--> statement-breakpoint
CREATE INDEX "email_outbox_batch_idx" ON "email_outbox" USING btree ("batch_id");