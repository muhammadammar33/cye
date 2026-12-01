"use client";

import { RotateCcw, Send, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { sendInvitations } from "@/app/admin/actions";
import { FormMessage, inputClass, SubmitButton, useFormAction } from "@/components/admin/ui";
import { parsePassList } from "@/lib/bulkEmail";
import { boldParts, splitEmails } from "@/lib/judgeEmail";
import { fillInvite, INVITE_MESSAGE, INVITE_SUBJECT } from "@/lib/invitation";

/** Official invitation: paste recipients (an email, or "Name, email"), edit the template, preview, send. */
export function InvitationForm() {
  const { state, onSubmit, pending } = useFormAction(sendInvitations);
  const [recipients, setRecipients] = useState("");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState(INVITE_SUBJECT);
  const [message, setMessage] = useState(INVITE_MESSAGE);
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parsePassList(recipients), [recipients]);
  const previewName = parsed.entries[0]?.name ?? "";
  const vars = { name: previewName };

  function confirmFirst(e: React.FormEvent<HTMLFormElement>) {
    if (!parsed.entries.length) return;
    if (!window.confirm(`Queue ${parsed.entries.length} invitation${parsed.entries.length === 1 ? "" : "s"}? They are held in Email outbox until you approve them.`)) {
      e.preventDefault();
      return;
    }
    onSubmit(e);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRecipients((prev) => (prev ? `${prev}\n${text}` : text));
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <form onSubmit={confirmFirst} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="block text-xs font-semibold text-slate-700">
          Recipients <span className="font-normal text-slate-500">(one per line: an email, or &ldquo;Name, email&rdquo; for a personalised greeting)</span>
          <textarea name="recipients" rows={4} required value={recipients} onChange={(e) => setRecipients(e.target.value)} placeholder={"Dr. Zubair Safdar, zubair.safdar@riphah.edu.pk\natyab.ahmed@riphah.edu.pk"} className={`${inputClass} font-normal`} />
        </label>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" aria-hidden />
            Upload CSV / text
          </button>
          <input ref={fileRef} type="file" accept=".csv,.txt,text/plain,text/csv" onChange={onFile} className="hidden" />
          <span className="text-slate-500">
            {parsed.entries.length} recipient{parsed.entries.length === 1 ? "" : "s"}
            {parsed.entries.filter((e) => e.name).length ? ` · ${parsed.entries.filter((e) => e.name).length} named` : ""}
            {parsed.invalid.length ? ` · ${parsed.invalid.length} invalid` : ""}
          </span>
        </div>
        <label className="block text-xs font-semibold text-slate-700">
          CC <span className="font-normal text-slate-500">(optional; added to every invitation — leave empty for a one-to-one invite)</span>
          <input name="cc" value={cc} onChange={(e) => setCc(e.target.value)} placeholder="info@capitalyouthexpo.com" className={inputClass} />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Subject
          <input name="subject" required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Message
          <textarea name="message" required rows={14} maxLength={8000} value={message} onChange={(e) => setMessage(e.target.value)} className={`${inputClass} font-normal leading-relaxed`} />
        </label>
        <p className="text-xs text-slate-500">
          Filled per recipient when sent: <code>{"{name}"}</code>, <code>{"{date}"}</code>, <code>{"{venue}"}</code> (filled details show in <strong>bold</strong>). Put any other text between <code>**double asterisks**</code> for bold; links starting with http are clickable. The email uses the CYE header and footer. Replies go to the info inbox.
        </p>
        <FormMessage state={state} />
        <div className="flex flex-wrap items-center gap-2">
          <SubmitButton pending={pending}>
            <Send className="h-4 w-4" aria-hidden />
            Queue {parsed.entries.length || ""} invitation{parsed.entries.length === 1 ? "" : "s"} for approval
          </SubmitButton>
          <button
            type="button"
            onClick={() => {
              setSubject(INVITE_SUBJECT);
              setMessage(INVITE_MESSAGE);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Reset wording
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Preview">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Preview {parsed.entries.length > 1 ? "(first recipient)" : ""}</p>
        <p className="mt-2 text-xs text-slate-500">To: {parsed.entries[0]?.email || "recipient's email"}</p>
        {splitEmails(cc).length ? <p className="text-xs text-slate-500">CC: {splitEmails(cc).join(", ")}</p> : null}
        <h2 className="mt-3 font-heading text-lg font-bold text-cye-blue">{fillInvite(subject, vars)}</h2>
        <div className="mt-3 space-y-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {fillInvite(message, vars, true)
            .split(/\n\s*\n/)
            .map((p, i) => (
              <p key={i}>
                {boldParts(p.trim()).map((part, j) => (part.bold ? <strong key={j} className="text-slate-900">{part.text}</strong> : <span key={j}>{part.text}</span>))}
              </p>
            ))}
        </div>
      </section>
    </div>
  );
}
