"use client";

import { CheckCircle2, Upload, XCircle } from "lucide-react";
import { useRef, useState } from "react";
import { disqualifyPending, qualifyByEmails } from "@/app/admin/actions";
import { FormMessage, inputClass, SubmitButton, useFormAction } from "@/components/admin/ui";

/** Quick "paste the qualifiers" flow for a pre-event competition, plus disqualifying everyone still pending. */
export function FinalizeCompetition({ competitions }: { competitions: { name: string; pending: number }[] }) {
  const qualify = useFormAction(qualifyByEmails);
  const disqualify = useFormAction(disqualifyPending);
  const [competition, setCompetition] = useState(competitions[0]?.name ?? "");
  const [emails, setEmails] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const pending = competitions.find((c) => c.name === competition)?.pending ?? 0;
  const emailCount = emails.split(/[\s,;]+/).filter((e) => e.includes("@")).length;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setEmails((prev) => (prev ? `${prev}\n${text}` : text));
    if (fileRef.current) fileRef.current.value = "";
  }

  function confirmQualify(e: React.FormEvent<HTMLFormElement>) {
    if (!emails.trim()) return;
    qualify.onSubmit(e);
  }
  function confirmDisqualify(e: React.FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Mark all ${pending} remaining Pending ${competition} team${pending === 1 ? "" : "s"} as Not qualified? You can still change individual teams afterwards.`)) {
      e.preventDefault();
      return;
    }
    disqualify.onSubmit(e);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-heading text-lg font-extrabold text-cye-blue">Finalize a competition</h2>
      <p className="mb-4 mt-1 text-sm text-slate-500">
        Paste the emails of the teams that qualified — they&apos;re marked Qualified and their Competitor passes go to the Email outbox. Then disqualify whoever is still pending.
      </p>

      <label className="block text-xs font-semibold text-slate-700">
        Competition
        <select value={competition} onChange={(e) => setCompetition(e.target.value)} className={inputClass}>
          {competitions.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.pending} pending)
            </option>
          ))}
        </select>
      </label>

      <form onSubmit={confirmQualify} className="mt-4">
        <input type="hidden" name="competition" value={competition} />
        <label className="block text-xs font-semibold text-slate-700">
          Qualified emails <span className="font-normal text-slate-500">(team lead or any member — any separators)</span>
          <textarea name="emails" rows={5} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder={"ayesha@example.com, bilal@example.com ..."} className={`${inputClass} font-normal`} />
        </label>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" aria-hidden />
            Upload CSV / text
          </button>
          <input ref={fileRef} type="file" accept=".csv,.txt,text/plain,text/csv" onChange={onFile} className="hidden" />
          <span className="text-slate-500">{emailCount} email{emailCount === 1 ? "" : "s"} in the list</span>
        </div>
        <FormMessage state={qualify.state} />
        <SubmitButton pending={qualify.pending}>
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          Mark Qualified &amp; send passes
        </SubmitButton>
      </form>

      <form onSubmit={confirmDisqualify} className="mt-5 border-t border-slate-100 pt-4">
        <input type="hidden" name="competition" value={competition} />
        <FormMessage state={disqualify.state} />
        <button
          type="submit"
          disabled={!pending || disqualify.pending}
          className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <XCircle className="h-4 w-4" aria-hidden />
          Disqualify all remaining Pending ({pending})
        </button>
        <p className="mt-1.5 text-xs text-slate-500">Sets every team still Pending in {competition} to Not qualified. Send their emails from “Send results”.</p>
      </form>
    </section>
  );
}
