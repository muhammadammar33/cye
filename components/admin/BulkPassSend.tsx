"use client";

import { Check, Loader2, Send } from "lucide-react";
import { sendUnsentPasses } from "@/app/admin/actions";
import { useFormAction } from "@/components/admin/ui";

/**
 * "Email all unsent" for the Passes page: emails every valid, never-emailed pass matching the current
 * pass-type and search filters (all pages, not just the rows shown).
 */
export function BulkPassSend({ count, category, q, scope }: { count: number; category: string; q: string; scope: string }) {
  const { state, onSubmit, pending } = useFormAction(sendUnsentPasses);
  // Stays mounted after a send that clears the list, so its result is still shown.
  if (!count && !pending && !state) return null;
  const noun = `${count} unsent ${scope ? `${scope} ` : ""}pass${count === 1 ? "" : "es"}`;
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-cye-blue" aria-live="polite">
        {pending ? (
          <span className="font-semibold">Sending {noun}… keep this page open.</span>
        ) : state?.ok || state?.error ? (
          <span className={`font-semibold ${state.error ? "text-red-600" : "text-emerald-700"}`}>{state.error ?? state.ok}</span>
        ) : (
          <span>
            <strong>{noun}</strong> {count === 1 ? "has" : "have"} not been emailed yet{q ? ` (matching "${q}")` : ""}.
          </span>
        )}
      </div>
      <form
        onSubmit={(event) => {
          if (!window.confirm(`Email ${noun} now? Each holder gets their pass by email.`)) {
            event.preventDefault();
            return;
          }
          onSubmit(event);
        }}
      >
        <input type="hidden" name="category" value={category} />
        <input type="hidden" name="q" value={q} />
        <button
          type="submit"
          disabled={pending || !count}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-grad-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-70"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : state?.ok ? <Check className="h-4 w-4" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
          {pending ? "Sending…" : count ? `Email all ${count} unsent` : "All sent"}
        </button>
      </form>
    </div>
  );
}
