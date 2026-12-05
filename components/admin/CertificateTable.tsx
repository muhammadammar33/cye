"use client";

import { Check, Eye, Loader2, Pencil, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { removeCertificatePerson, saveCertificate, sendCertificates } from "@/app/admin/certificateActions";
import { FormMessage, inputClass, SubmitButton, useFormAction } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

export type CertRow = {
  key: string;
  name: string;
  email: string;
  line: string;
  detail: string;
  status: string;
  cert: { name: string; email: string; line: string | null; token: string; emailedAt: string | null; viewedAt: string | null } | null;
};

const when = (iso: string) => new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }).format(new Date(iso));
const previewHref = (name: string, line: string | null, kind: string) =>
  `/admin/certificate-preview?${new URLSearchParams({ name, line: line ?? "", kind })}`;

function EditRow({ row, source, kind, onDone }: { row: CertRow; source: string; kind: string; onDone: () => void }) {
  const { state, onSubmit, pending } = useFormAction(saveCertificate);
  return (
    <form onSubmit={onSubmit} className="mt-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="key" value={row.key} />
      <label className="block text-xs font-semibold text-slate-600">
        Name on certificate
        <input name="name" defaultValue={row.cert?.name ?? row.name} required maxLength={120} className={inputClass} />
      </label>
      <label className="block text-xs font-semibold text-slate-600">
        Email
        <input name="email" type="email" defaultValue={row.cert?.email || row.email} maxLength={200} placeholder="Needed to send the certificate" className={inputClass} />
      </label>
      <label className="block text-xs font-semibold text-slate-600">
        Line under the name
        <input name="line" defaultValue={row.cert ? (row.cert.line ?? "") : row.line} maxLength={160} className={inputClass} />
      </label>
      <div className="flex items-center gap-2">
        <SubmitButton pending={pending} className="px-3 py-1.5 text-xs">Save</SubmitButton>
        <button type="button" onClick={onDone} className="text-xs font-semibold text-slate-500 hover:text-slate-800">Close</button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/** People in one certificate list, with selection, preview, edit and send. */
export function CertificateTable({ rows, source, kind, kindLabel, unsent }: { rows: CertRow[]; source: string; kind: string; kindLabel: string; unsent: number }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const bulk = useFormAction(sendCertificates);
  const single = useFormAction(sendCertificates);
  const [singleKey, setSingleKey] = useState<string | null>(null);
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.key));
  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const confirmSend = (event: React.FormEvent<HTMLFormElement>) => {
    const mode = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "unsent" ? "unsent" : "selected";
    const n = mode === "unsent" ? unsent : selected.size;
    if (!window.confirm(`Email the Certificate of ${kindLabel} to ${n} ${n === 1 ? "person" : "people"}?`)) {
      event.preventDefault();
      return;
    }
    // useFormAction reads the form's fields (not the clicked button), so the mode goes in the hidden field.
    event.currentTarget.querySelector<HTMLInputElement>("input[name=mode]")!.value = mode;
    bulk.onSubmit(event);
  };

  return (
    <>
      <form onSubmit={confirmSend} className="mb-4 flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 lg:flex-row lg:items-end lg:justify-between">
        <input type="hidden" name="source" value={source} />
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="mode" value="selected" />
        {[...selected].map((key) => (
          <input key={key} type="hidden" name="key" value={key} />
        ))}
        <label className="block flex-1 text-xs font-semibold text-slate-600">
          Line under the name (optional; leave empty to keep each person&apos;s own line)
          <input name="line" maxLength={160} placeholder="e.g. 1st Position · Hackathon" className={`${inputClass} bg-white`} />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            value="selected"
            disabled={bulk.pending || !selected.size}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-cye-blue bg-white px-4 py-2 text-sm font-semibold text-cye-blue disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden />
            Send to selected ({selected.size})
          </button>
          <button
            type="submit"
            value="unsent"
            disabled={bulk.pending || !unsent}
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-grad-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {bulk.pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
            {bulk.pending ? "Sending… keep this page open" : unsent ? `Send to all not sent (${unsent})` : "All sent"}
          </button>
        </div>
      </form>
      {bulk.state ? (
        <div className="mb-4">
          <FormMessage state={bulk.state} />
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allSelected}
                    onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.key)))}
                    className="h-4 w-4 accent-cye-orange"
                  />
                </th>
                <th className="px-4 py-2.5">Name on certificate</th>
                <th className="px-4 py-2.5">Line under the name</th>
                <th className="px-4 py-2.5">Details</th>
                <th className="px-4 py-2.5">Certificate</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {rows.map((r) => {
                const name = r.cert?.name ?? r.name;
                const line = r.cert ? r.cert.line : r.line;
                const sendingThis = single.pending && singleKey === r.key;
                return (
                  <tr key={r.key} className={cn(selected.has(r.key) && "bg-orange-50/50")}>
                    <td className="px-4 py-3">
                      <input type="checkbox" aria-label={`Select ${name}`} checked={selected.has(r.key)} onChange={() => toggle(r.key)} className="h-4 w-4 accent-cye-orange" />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-cye-ink">{name}</p>
                      {r.cert?.email || r.email ? <p className="text-slate-500">{r.cert?.email || r.email}</p> : <p className="text-xs font-semibold text-red-600">No email yet</p>}
                      {editing === r.key ? <EditRow row={r} source={source} kind={kind} onDone={() => setEditing(null)} /> : null}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{line || <span className="text-slate-400">—</span>}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {r.detail}
                      <span className="mt-1 block font-semibold text-slate-600 first-letter:uppercase">{r.status.replace(/_/g, " ")}</span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {r.cert?.emailedAt ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                          <Check className="h-3 w-3" aria-hidden />
                          Sent
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-600">Not sent</span>
                      )}
                      {r.cert?.emailedAt ? <p className="mt-1 text-slate-500">{when(r.cert.emailedAt)}</p> : null}
                      {r.cert?.viewedAt ? <p className="text-emerald-700">Opened {when(r.cert.viewedAt)}</p> : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <a href={r.cert ? `/certificate/${r.cert.token}` : previewHref(name, line, kind)} target="_blank" className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                          <Eye className="h-3.5 w-3.5" aria-hidden />
                          View
                        </a>
                        <button type="button" onClick={() => setEditing(editing === r.key ? null : r.key)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                          <Pencil className="h-3.5 w-3.5" aria-hidden />
                          Edit
                        </button>
                        <form
                          onSubmit={(event) => {
                            if (!window.confirm(`${r.cert?.emailedAt ? "Re-send" : "Send"} ${name}'s Certificate of ${kindLabel} to ${r.email}?`)) {
                              event.preventDefault();
                              return;
                            }
                            setSingleKey(r.key);
                            single.onSubmit(event);
                          }}
                        >
                          <input type="hidden" name="source" value={source} />
                          <input type="hidden" name="kind" value={kind} />
                          <input type="hidden" name="mode" value="selected" />
                          <input type="hidden" name="key" value={r.key} />
                          <button type="submit" disabled={single.pending} className="inline-flex items-center gap-1 rounded-lg bg-grad-orange px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-60">
                            {sendingThis ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Send className="h-3.5 w-3.5" aria-hidden />}
                            {r.cert?.emailedAt ? "Re-send" : "Send"}
                          </button>
                        </form>
                        {r.key.startsWith("manual:") ? (
                          <form
                            action={removeCertificatePerson.bind(null, r.key)}
                            onSubmit={(event) => {
                              if (!window.confirm(`Remove ${name} from this list?`)) event.preventDefault();
                            }}
                          >
                            <button type="submit" aria-label={`Remove ${name}`} className="inline-flex items-center rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50">
                              <Trash2 className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          </form>
                        ) : null}
                      </div>
                      {singleKey === r.key && single.state && !single.pending ? (
                        <div className="mt-1.5">
                          <FormMessage state={single.state} />
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {!rows.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">Nobody in this list.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
