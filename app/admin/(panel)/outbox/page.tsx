import { desc, eq, ne } from "drizzle-orm";
import { approveAllOutbox, approveOutbox, skipOutbox } from "@/app/admin/actions";
import { formatDate, PageHeader } from "@/components/admin/StatusBadge";
import { ConfirmForm, SubmitButton } from "@/components/admin/ui";
import { requireDb, schema as s } from "@/lib/db";

type Row = typeof s.emailOutbox.$inferSelect;

function groupByBatch(rows: Row[]) {
  const map = new Map<string, Row[]>();
  for (const r of rows) (map.get(r.batchId) ?? map.set(r.batchId, []).get(r.batchId)!).push(r);
  return [...map.values()];
}

/** Email outbox: every email the website produces waits here until an admin approves or skips it. */
export default async function OutboxPage() {
  const db = requireDb();
  const [pending, history] = await Promise.all([
    db.select().from(s.emailOutbox).where(eq(s.emailOutbox.status, "pending")).orderBy(desc(s.emailOutbox.createdAt)),
    db.select().from(s.emailOutbox).where(ne(s.emailOutbox.status, "pending")).orderBy(desc(s.emailOutbox.sentAt)).limit(40),
  ]);
  const batches = groupByBatch(pending);

  return (
    <>
      <PageHeader
        title="Email outbox"
        description="Every email the website sends waits here for your approval. Preview it, then Approve to send or Skip to cancel. A batch of many emails shows one sample and is sent to all recipients on approval."
        actions={
          pending.length ? (
            <ConfirmForm action={approveAllOutbox} message={`Send all ${pending.length} queued email${pending.length === 1 ? "" : "s"} now?`}>
              <SubmitButton>Approve all ({pending.length})</SubmitButton>
            </ConfirmForm>
          ) : undefined
        }
      />

      {batches.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">No emails are waiting for approval.</div>
      ) : (
        <div className="space-y-4">
          {batches.map((rows) => {
            const sample = rows[0];
            const recipients = rows.map((r) => r.recipient);
            return (
              <section key={sample.batchId} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
                  <div>
                    <p className="font-heading text-base font-bold text-cye-blue">{sample.label}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {rows.length} email{rows.length === 1 ? "" : "s"} · {sample.kind} · queued {formatDate(sample.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <ConfirmForm action={approveOutbox.bind(null, sample.batchId)} message={`Send ${rows.length} email${rows.length === 1 ? "" : "s"} now?`}>
                      <SubmitButton>Approve &amp; send</SubmitButton>
                    </ConfirmForm>
                    <ConfirmForm action={skipOutbox.bind(null, sample.batchId)} message={`Skip ${rows.length} email${rows.length === 1 ? "" : "s"}? They will not be sent.`}>
                      <button type="submit" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                        Skip
                      </button>
                    </ConfirmForm>
                  </div>
                </div>
                <div className="space-y-3 p-5">
                  <div className="grid gap-1 text-sm sm:grid-cols-[6rem_1fr]">
                    <span className="font-semibold text-slate-500">To</span>
                    <span className="text-slate-800">
                      {rows.length === 1 ? recipients[0] : `${rows.length} recipients: ${recipients.slice(0, 5).join(", ")}${rows.length > 5 ? `, +${rows.length - 5} more` : ""}`}
                    </span>
                    {sample.cc?.length ? (
                      <>
                        <span className="font-semibold text-slate-500">CC</span>
                        <span className="text-slate-800">{sample.cc.join(", ")}</span>
                      </>
                    ) : null}
                    <span className="font-semibold text-slate-500">Subject</span>
                    <span className="font-semibold text-slate-800">{sample.subject}</span>
                  </div>
                  <details className="rounded-xl border border-slate-200 bg-slate-50">
                    <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-cye-blue">Preview {rows.length > 1 ? "sample email" : ""}</summary>
                    <div className="border-t border-slate-200 bg-white p-2">
                      <iframe title={`Preview of ${sample.subject}`} sandbox="" srcDoc={sample.html} className="h-[560px] w-full rounded-lg border border-slate-200 bg-white" />
                    </div>
                  </details>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {history.length ? (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <h2 className="px-5 pt-4 font-heading text-base font-bold text-cye-blue">Recent</h2>
          <div className="overflow-x-auto">
            <table className="mt-2 w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-2">Status</th>
                  <th className="px-5 py-2">Subject</th>
                  <th className="px-5 py-2">To</th>
                  <th className="px-5 py-2 text-right">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.status === "sent" ? "bg-emerald-50 text-emerald-700" : r.status === "failed" ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-500"}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-slate-700">{r.subject}</td>
                    <td className="px-5 py-2.5 text-slate-500">{r.recipient}</td>
                    <td className="px-5 py-2.5 text-right text-slate-500">{r.sentAt ? formatDate(r.sentAt) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}
