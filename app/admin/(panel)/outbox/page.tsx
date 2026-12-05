import { count, desc, eq, sql, type SQL } from "drizzle-orm";
import Link from "next/link";
import { sendPendingEmails } from "@/app/admin/actions";
import { formatDate, PageHeader } from "@/components/admin/StatusBadge";
import { ConfirmForm } from "@/components/admin/ui";
import { requireDb, schema as s } from "@/lib/db";

const PAGE_SIZE = 50;
type Row = typeof s.emailOutbox.$inferSelect;

/** Sent emails: a log of every email the website has sent, so you can review and verify what went out. */
export default async function SentEmailsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
  const filter = ["sent", "failed"].includes(one(params.status)) ? one(params.status) : "";
  const page = Math.max(1, Number(one(params.page)) || 1);
  const where: SQL | undefined = filter ? eq(s.emailOutbox.status, filter) : undefined;
  const orderCol = sql`coalesce(${s.emailOutbox.sentAt}, ${s.emailOutbox.createdAt})`;

  const db = requireDb();
  const [rows, [{ total }], [{ failed }], [{ pending }]] = await Promise.all([
    db.select().from(s.emailOutbox).where(where).orderBy(desc(orderCol), desc(s.emailOutbox.id)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(s.emailOutbox).where(where),
    db.select({ failed: count() }).from(s.emailOutbox).where(eq(s.emailOutbox.status, "failed")),
    db.select({ pending: count() }).from(s.emailOutbox).where(eq(s.emailOutbox.status, "pending")),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (over: Record<string, string>) => {
    const sp = new URLSearchParams({ ...(filter && { status: filter }), ...over });
    for (const [k, v] of [...sp]) if (!v) sp.delete(k);
    const str = sp.toString();
    return `/admin/outbox${str ? `?${str}` : ""}`;
  };

  const tab = (key: string, label: string) => (
    <Link href={link({ status: key, page: "" })} className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${filter === key ? "bg-cye-blue text-white" : "border border-slate-300 text-slate-600 hover:bg-slate-50"}`}>
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Sent emails"
        description="Every email the website sends is recorded here so you can review and verify what went out. Emails send automatically — no approval needed. Any that fail show here as “Not sent” with the reason."
      />

      {pending > 0 ? (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-amber-900">
            <strong>{pending}</strong> email{pending === 1 ? "" : "s"} were queued before automatic sending was turned on and <strong>never sent</strong> (sponsor, stall, startup and other confirmations). Send them now?
          </p>
          <ConfirmForm action={sendPendingEmails} message={`Send the ${pending} email${pending === 1 ? "" : "s"} that were never delivered? Some may be old confirmations.`}>
            <button type="submit" className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700">
              Send the {pending} pending email{pending === 1 ? "" : "s"}
            </button>
          </ConfirmForm>
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tab("", "All")}
        {tab("sent", "Sent")}
        {tab("failed", `Not sent${failed ? ` (${failed})` : ""}`)}
        <span className="ml-auto text-xs text-slate-500">{total} email{total === 1 ? "" : "s"}</span>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">No emails {filter === "failed" ? "have failed" : filter === "sent" ? "sent" : "yet"}.</div>
      ) : (
        <div className="space-y-2">
          {rows.map((r: Row) => (
            <details key={r.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm hover:bg-slate-50">
                {r.status === "failed" ? (
                  <span className="shrink-0 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">Not sent</span>
                ) : r.status === "sent" ? (
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">Sent</span>
                ) : (
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">Pending</span>
                )}
                <span className="min-w-0 flex-1 truncate font-semibold text-cye-ink">{r.subject}</span>
                <span className="truncate text-slate-500">{r.recipient}</span>
                <span className="shrink-0 text-xs text-slate-400">{formatDate(r.sentAt ?? r.createdAt)}</span>
              </summary>
              <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
                <p>
                  <span className="font-semibold text-slate-500">To:</span> {r.recipient}
                  {r.cc?.length ? <> · <span className="font-semibold text-slate-500">CC:</span> {r.cc.join(", ")}</> : null}
                  {r.replyTo ? <> · <span className="font-semibold text-slate-500">Reply-to:</span> {r.replyTo}</> : null}
                </p>
                <p className="mt-0.5"><span className="font-semibold text-slate-500">Type:</span> {r.label || r.kind}</p>
                {r.status === "failed" ? <p className="mt-1 rounded-lg bg-red-50 px-3 py-2 text-red-700"><span className="font-semibold">Reason not sent:</span> {r.error || "Delivery failed."}</p> : null}
                <iframe sandbox="" srcDoc={r.html} title={`Email to ${r.recipient}`} className="mt-3 h-96 w-full rounded-xl border border-slate-200 bg-white" />
              </div>
            </details>
          ))}
        </div>
      )}

      {pages > 1 ? (
        <div className="mt-5 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={link({ page: String(page - 1) })} className="rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">← Newer</Link> : <span />}
          <span className="text-slate-500">Page {page} of {pages}</span>
          {page < pages ? <Link href={link({ page: String(page + 1) })} className="rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">Older →</Link> : <span />}
        </div>
      ) : null}
    </>
  );
}
