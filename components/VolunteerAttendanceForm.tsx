"use client";

import { FormEvent, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Field, fieldClass } from "@/components/ui/Field";
import { FormError, FormSuccess, Honeypot, HONEYPOT_FIELD, type FormState } from "@/components/ui/FormStatus";
import { cn } from "@/lib/cn";

/** One team's volunteer attendance form. */
export function VolunteerAttendanceForm({ team, teamName, to }: { team: string; teamName: string; to: string }) {
  const [state, setState] = useState<FormState>({ status: "idle" });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      team,
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      phone: String(form.get("phone") ?? ""),
      work: String(form.get("work") ?? ""),
      hp: String(form.get(HONEYPOT_FIELD) ?? ""),
    };
    setState({ status: "sending" });
    try {
      const res = await fetch("/api/volunteer-attendance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (result?.ok) setState({ status: "sent" });
      else setState({ status: "error", error: `${result?.error ?? "Something went wrong. Please try again."} If this keeps happening, email ${to}.` });
    } catch {
      setState({ status: "error", error: "Network error. Check your connection and try again." });
    }
  }

  if (state.status === "sent") {
    return (
      <FormSuccess title="Thank you for volunteering!">
        Your attendance for {teamName} has been recorded. Your certificate will be shared with you after we verify the records.
      </FormSuccess>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative grid gap-4 sm:grid-cols-2">
      <Honeypot />
      <p className="rounded-2xl bg-orange-50 px-4 py-3 text-sm font-medium text-cye-ink/80 sm:col-span-2">
        Use the <strong>same email and phone number</strong> you gave when you registered as a volunteer, so we can match your record.
      </p>
      <Field label="Full name" className="sm:col-span-2">
        <input name="name" required autoComplete="name" maxLength={120} placeholder="As it should appear on your certificate" className={fieldClass} />
      </Field>
      <Field label="Email (used at registration)">
        <input name="email" type="email" required autoComplete="email" maxLength={200} className={fieldClass} />
      </Field>
      <Field label="Phone (used at registration)">
        <input name="phone" type="tel" required autoComplete="tel" maxLength={30} placeholder="03XX XXXXXXX" className={fieldClass} />
      </Field>
      <Field label="What did you do at the event?" className="sm:col-span-2">
        <textarea name="work" rows={4} required maxLength={2000} placeholder="e.g. Managed the registration desk at Hall A, guided guests to the main stage..." className={cn(fieldClass, "resize-y")} />
      </Field>
      <FormError state={state} />
      <button
        type="submit"
        disabled={state.status === "sending"}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-grad-orange px-6 py-3 font-heading text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-cye-orange/25 transition-all hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-wait disabled:opacity-70 sm:col-span-2"
      >
        {state.status === "sending" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
        {state.status === "sending" ? "Submitting..." : "Submit attendance"}
      </button>
    </form>
  );
}
