import { and, eq, notInArray, sql } from "drizzle-orm";
import { PageHeader } from "@/components/admin/StatusBadge";
import { BulkEmailForm } from "@/components/admin/BulkEmailForm";
import { requireDb, schema as s } from "@/lib/db";
import { VOLUNTEER_ROLES } from "@/data/event";
import { TYPE_LABELS } from "@/lib/submissions";

// Registration types you would email as a group; volunteers are covered by the role breakdown, contact messages aren't recipients.
const EXCLUDED_TYPES = ["volunteer", "contact"] as const;

/** Compose a bulk email to a website group (a volunteer role or a registration type) or a pasted/uploaded list. */
export default async function BulkEmailPage() {
  const db = requireDb();
  const uniqueEmails = sql<number>`count(distinct lower(${s.submissions.email}))::int`;

  // Unique, non-rejected volunteer emails per role (archived included; the send excludes them unless kept).
  const roleRows = await db
    .select({ role: s.submissions.subject, n: uniqueEmails })
    .from(s.submissions)
    .where(and(eq(s.submissions.type, "volunteer"), notInArray(s.submissions.status, ["rejected"])))
    .groupBy(s.submissions.subject);
  const roleCounts = new Map(roleRows.map((r) => [r.role, r.n]));
  const roles = VOLUNTEER_ROLES.map((r) => ({ name: r.name, count: roleCounts.get(r.name) ?? 0 }));

  // Unique, non-rejected emails per registration type (Talent Tribute, Competitions, Sponsors, …).
  const typeRows = await db
    .select({ type: s.submissions.type, n: uniqueEmails })
    .from(s.submissions)
    .where(notInArray(s.submissions.status, ["rejected"]))
    .groupBy(s.submissions.type);
  const groups = typeRows
    .filter((r) => r.n > 0 && !EXCLUDED_TYPES.includes(r.type as (typeof EXCLUDED_TYPES)[number]))
    .map((r) => ({ type: r.type, label: TYPE_LABELS[r.type], count: r.n }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <>
      <PageHeader title="Bulk email" description="Send one email to many people. Pick a website group (a volunteer role or a registration type like Talent Tribute), or paste/upload a list. It sends right away, and every email is recorded in Sent emails for you to review." />
      <BulkEmailForm roles={roles} groups={groups} />
    </>
  );
}
