"use client";

import { UserPlus } from "lucide-react";
import { addCertificatePerson } from "@/app/admin/certificateActions";
import { FormMessage, inputClass, SubmitButton, useFormAction } from "@/components/admin/ui";

/** Adds someone without a pass to the Core Team or Focal Persons certificate list. */
export function AddCertificatePerson({ source, kind, linePlaceholder }: { source: string; kind: string; linePlaceholder: string }) {
  const { state, onSubmit, pending } = useFormAction(addCertificatePerson);
  return (
    <details className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-cye-blue">
        <UserPlus className="h-4 w-4" aria-hidden />
        Add a person who has no pass
      </summary>
      <form onSubmit={onSubmit} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <input type="hidden" name="source" value={source} />
        <input type="hidden" name="kind" value={kind} />
        <label className="block text-xs font-semibold text-slate-600">
          Name
          <input name="name" required maxLength={120} className={inputClass} />
        </label>
        <label className="block text-xs font-semibold text-slate-600">
          Email
          <input name="email" type="email" required maxLength={200} className={inputClass} />
        </label>
        <label className="block text-xs font-semibold text-slate-600">
          Line under the name
          <input name="line" maxLength={160} placeholder={linePlaceholder} className={inputClass} />
        </label>
        <SubmitButton pending={pending}>Add</SubmitButton>
        <div className="sm:col-span-4">
          <FormMessage state={state} />
        </div>
      </form>
    </details>
  );
}
