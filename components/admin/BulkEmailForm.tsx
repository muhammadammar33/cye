"use client";

import { Send, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { sendBulkEmail } from "@/app/admin/actions";
import { FormMessage, inputClass, SubmitButton, useFormAction } from "@/components/admin/ui";
import { boldParts } from "@/lib/judgeEmail";
import { parseRecipients } from "@/lib/bulkEmail";

type Role = { name: string; count: number };
type Group = { type: string; label: string; count: number };

/** Renders the message preview the same way the email does: paragraphs, **bold**, and clickable links. */
function MessagePreview({ text }: { text: string }) {
  return (
    <div className="space-y-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
      {text.trim().split(/\n\s*\n/).map((para, i) => (
        <p key={i}>
          {boldParts(para.trim()).map((part, j) =>
            part.bold ? (
              <strong key={j} className="text-slate-900">
                {part.text}
              </strong>
            ) : (
              part.text.split(/(https?:\/\/[^\s]+)/).map((seg, k) =>
                /^https?:\/\//.test(seg) ? (
                  <span key={k} className="break-all text-cye-orange underline">
                    {seg}
                  </span>
                ) : (
                  <span key={k}>{seg}</span>
                ),
              )
            ),
          )}
        </p>
      ))}
    </div>
  );
}

export function BulkEmailForm({ roles, groups }: { roles: Role[]; groups: Group[] }) {
  const { state, onSubmit, pending } = useFormAction(sendBulkEmail);

  // Each selectable website group as "role:<name>" or "type:<type>", with its label and count.
  const options = useMemo(
    () => [
      ...roles.map((r) => ({ value: `role:${r.name}`, label: `${r.name} volunteers`, short: `${r.name} volunteers`, count: r.count })),
      ...groups.map((g) => ({ value: `type:${g.type}`, label: g.label, short: g.label, count: g.count })),
    ],
    [roles, groups],
  );

  const [mode, setMode] = useState<"group" | "list">("group");
  const [selected, setSelected] = useState(options[0]?.value ?? "");
  const [recipients, setRecipients] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseRecipients(recipients), [recipients]);
  const current = options.find((o) => o.value === selected);
  const count = mode === "group" ? current?.count ?? 0 : parsed.valid.length;
  const toLabel = mode === "group" ? `${count} ${current?.short ?? "recipients"}` : `${count} recipients`;

  function confirmFirst(e: React.FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Queue this email to ${toLabel}? It is held in Email outbox until you approve it.`)) {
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
        <input type="hidden" name="mode" value={mode} />
        <div className="flex gap-2">
          {(["group", "list"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${mode === m ? "bg-cye-blue text-white" : "border border-slate-300 text-slate-600 hover:bg-slate-50"}`}
            >
              {m === "group" ? "Website sign-ups" : "Paste / upload list"}
            </button>
          ))}
        </div>

        {mode === "group" ? (
          <>
            <label className="block text-xs font-semibold text-slate-700">
              Recipient group
              <select name="group" value={selected} onChange={(e) => setSelected(e.target.value)} className={inputClass}>
                {roles.length ? (
                  <optgroup label="Volunteer roles">
                    {roles.map((r) => (
                      <option key={r.name} value={`role:${r.name}`}>
                        {r.name} ({r.count})
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {groups.length ? (
                  <optgroup label="Registrations">
                    {groups.map((g) => (
                      <option key={g.type} value={`type:${g.type}`}>
                        {g.label} ({g.count})
                      </option>
                    ))}
                  </optgroup>
                ) : null}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="includeArchived" defaultChecked className="h-4 w-4 accent-cye-orange" />
              Include archived sign-ups (anti-spam flagged; usually real people)
            </label>
          </>
        ) : (
          <>
            <label className="block text-xs font-semibold text-slate-700">
              Recipients <span className="font-normal text-slate-500">(paste emails, any separators)</span>
              <textarea name="recipients" rows={6} value={recipients} onChange={(e) => setRecipients(e.target.value)} placeholder="a@example.com, b@example.com ..." className={`${inputClass} font-normal`} />
            </label>
            <div className="flex items-center gap-3 text-xs">
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" aria-hidden />
                Upload CSV / text
              </button>
              <input ref={fileRef} type="file" accept=".csv,.txt,text/plain,text/csv" onChange={onFile} className="hidden" />
              <span className="text-slate-500">
                {parsed.valid.length} valid
                {parsed.fixed.length ? ` · ${parsed.fixed.length} typo${parsed.fixed.length === 1 ? "" : "s"} fixed` : ""}
                {parsed.duplicates ? ` · ${parsed.duplicates} duplicate${parsed.duplicates === 1 ? "" : "s"} removed` : ""}
                {parsed.invalid.length ? ` · ${parsed.invalid.length} invalid` : ""}
              </span>
            </div>
            {parsed.invalid.length ? <p className="text-xs text-red-600">Invalid, skipped: {parsed.invalid.slice(0, 8).join(", ")}{parsed.invalid.length > 8 ? "…" : ""}</p> : null}
          </>
        )}

        <label className="block text-xs font-semibold text-slate-700">
          Subject
          <input name="subject" required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} />
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Message
          <textarea name="message" required rows={14} maxLength={8000} value={message} onChange={(e) => setMessage(e.target.value)} className={`${inputClass} font-normal leading-relaxed`} placeholder={"Dear Participant,\n\nThank you for registering ...\n\nWhatsApp Group:\nhttps://chat.whatsapp.com/...\n\nBest Regards,\nTeam Capital Youth Expo"} />
        </label>
        <p className="text-xs text-slate-500">Put text between **double asterisks** for bold. Links starting with http are clickable. The email uses the CYE header and footer.</p>
        <FormMessage state={state} />
        <SubmitButton pending={pending}>
          <Send className="h-4 w-4" aria-hidden />
          Queue {count} email{count === 1 ? "" : "s"} for approval
        </SubmitButton>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Preview">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Preview</p>
        <p className="mt-2 text-xs text-slate-500">To: {toLabel}</p>
        <h2 className="mt-3 font-heading text-lg font-bold text-cye-blue">{subject || "Subject"}</h2>
        <div className="mt-3">{message ? <MessagePreview text={message} /> : <p className="text-sm text-slate-400">Your message preview appears here.</p>}</div>
      </section>
    </div>
  );
}
