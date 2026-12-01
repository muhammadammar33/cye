"use client";

import { Check, Loader2, Send } from "lucide-react";
import { resendPass } from "@/app/admin/actions";
import { useFormAction } from "@/components/admin/ui";

/** Send / resend a pass email. Shows a spinner while sending, then "Sent" on success. Failures appear in Sent emails. */
export function PassSendButton({ id, emailed, label }: { id: number; emailed: boolean; label?: string }) {
  const { state, onSubmit, pending } = useFormAction(resendPass);
  const done = Boolean(state?.ok);
  const idle = label ?? (emailed ? "Resend" : "Send");
  return (
    <form onSubmit={onSubmit}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending || done}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:cursor-default ${
          done ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-300 text-slate-700 hover:bg-slate-50"
        }`}
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : done ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Send className="h-3.5 w-3.5" aria-hidden />}
        {pending ? "Sending…" : done ? "Sent" : idle}
      </button>
    </form>
  );
}
