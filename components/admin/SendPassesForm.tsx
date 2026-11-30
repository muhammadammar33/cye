"use client";

import { Ticket, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { sendPassesToList } from "@/app/admin/actions";
import { FormMessage, inputClass, SubmitButton, useFormAction } from "@/components/admin/ui";
import { parsePassList } from "@/lib/bulkEmail";
import { PASS_CATEGORIES, type PassCategory } from "@/lib/passCategories";

export function SendPassesForm({ categories }: { categories: { key: PassCategory; label: string }[] }) {
  const { state, onSubmit, pending } = useFormAction(sendPassesToList);
  const [category, setCategory] = useState<PassCategory>(categories[0]?.key ?? "visitor");
  const [detail, setDetail] = useState("");
  const [list, setList] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parsePassList(list), [list]);
  const withNames = parsed.entries.filter((e) => e.name).length;
  const emailOnly = parsed.entries.length - withNames;
  const label = PASS_CATEGORIES[category].label;

  function confirmFirst(e: React.FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Issue ${parsed.entries.length} ${label} pass${parsed.entries.length === 1 ? "" : "es"}? The emails are held in Email outbox until you approve them.`)) {
      e.preventDefault();
      return;
    }
    onSubmit(e);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setList((prev) => (prev ? `${prev}\n${text}` : text));
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={confirmFirst} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="block text-xs font-semibold text-slate-700">
          Pass type
          <select name="category" value={category} onChange={(e) => setCategory(e.target.value as PassCategory)} className={inputClass}>
            {categories.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Detail on the pass <span className="font-normal text-slate-500">(optional, e.g. the competition or category)</span>
          <input name="detail" value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={200} placeholder="e.g. Talent Tribute · National Qualifier" className={inputClass} />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Candidates <span className="font-normal text-slate-500">(one per line: an email, or &ldquo;Name, email&rdquo;)</span>
          <textarea name="list" rows={10} value={list} onChange={(e) => setList(e.target.value)} placeholder={"ayesha@example.com\nBilal Khan, bilal@example.com\nSana Tariq <sana@example.com>"} className={`${inputClass} font-normal`} />
        </label>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" aria-hidden />
            Upload CSV / text
          </button>
          <input ref={fileRef} type="file" accept=".csv,.txt,text/plain,text/csv" onChange={onFile} className="hidden" />
          <span className="text-slate-500">
            {parsed.entries.length} recipient{parsed.entries.length === 1 ? "" : "s"}
            {withNames ? ` · ${withNames} with name` : ""}
            {emailOnly ? ` · ${emailOnly} email-only` : ""}
            {parsed.duplicates ? ` · ${parsed.duplicates} duplicate${parsed.duplicates === 1 ? "" : "s"} removed` : ""}
            {parsed.invalid.length ? ` · ${parsed.invalid.length} invalid` : ""}
          </span>
        </div>
        {parsed.invalid.length ? <p className="text-xs text-red-600">Invalid lines: {parsed.invalid.slice(0, 5).join(" · ")}{parsed.invalid.length > 5 ? "…" : ""}</p> : null}
        <p className="text-xs text-slate-500">Email-only lines borrow the name from a matching website registration. Anyone who already holds a valid {label} pass is skipped. Nothing sends until you approve it in Email outbox.</p>
        <FormMessage state={state} />
        <SubmitButton pending={pending}>
          <Ticket className="h-4 w-4" aria-hidden />
          Issue {parsed.entries.length} pass{parsed.entries.length === 1 ? "" : "es"}
        </SubmitButton>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="How it works">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">How this works</p>
        <ol className="mt-3 space-y-2.5 text-sm text-slate-600">
          <li><span className="font-semibold text-slate-800">1.</span> Pick the pass type and paste your candidates — one per line.</li>
          <li><span className="font-semibold text-slate-800">2.</span> A bare email works if the person already registered on the site (their name is pulled automatically). For offline people, write <span className="rounded bg-slate-100 px-1 font-mono text-xs">Name, email</span>.</li>
          <li><span className="font-semibold text-slate-800">3.</span> Each person gets a <span className="font-semibold">{label}</span> pass with its own QR code. Duplicates (anyone who already has one) are skipped.</li>
          <li><span className="font-semibold text-slate-800">4.</span> The pass emails land in <span className="font-semibold">Email outbox</span> — review the sample and approve to send.</li>
        </ol>
        <p className="mt-4 rounded-xl bg-cye-mist px-3 py-2 text-xs text-slate-600">To stop a pass working at the gate later, cancel it on the <span className="font-semibold">Passes</span> page.</p>
      </section>
    </div>
  );
}
