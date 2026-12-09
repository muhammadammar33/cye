DROP INDEX "volunteer_attendance_team_email_idx";--> statement-breakpoint
CREATE INDEX "volunteer_attendance_team_email_idx" ON "volunteer_attendance" USING btree ("team","email");