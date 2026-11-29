import { and, eq, notInArray, sql } from "drizzle-orm";
import { PageHeader } from "@/components/admin/StatusBadge";
import { BulkEmailForm } from "@/components/admin/BulkEmailForm";
import { requireDb, schema as s } from "@/lib/db";
import { VOLUNTEER_ROLES } from "@/data/event";

/** Compose a bulk email to a volunteer role (from website sign-ups) or a pasted/uploaded list. */
export default async function BulkEmailPage() {
  const db = requireDb();
  // Unique, non-rejected volunteer emails per role (archived included; the send excludes them unless kept).
  const rows = await db
    .select({ role: s.submissions.subject, n: sql<number>`count(distinct lower(${s.submissions.email}))::int` })
    .from(s.submissions)
    .where(and(eq(s.submissions.type, "volunteer"), notInArray(s.submissions.status, ["rejected"])))
    .groupBy(s.submissions.subject);
  const counts = new Map(rows.map((r) => [r.role, r.n]));
  const roles = VOLUNTEER_ROLES.map((r) => ({ name: r.name, count: counts.get(r.name) ?? 0 }));

  return (
    <>
      <PageHeader title="Bulk email" description="Send one email to many people. Pick a volunteer role from the website sign-ups, or paste/upload a list. It is queued to the Email outbox for your approval before anything is sent." />
      <BulkEmailForm roles={roles} />
    </>
  );
}
