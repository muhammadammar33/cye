"use client";

import { Link2 } from "lucide-react";
import { linkVolunteerAttendance } from "@/app/admin/volunteerAttendanceActions";
import { FormMessage, inputClass, SubmitButton, useFormAction } from "@/components/admin/ui";

/** Links an unmatched attendance entry to a registration by its ID, email or phone. */
export function LinkAttendanceForm({ id }: { id: number }) {
  const { state, onSubmit, pending } = useFormAction(linkVolunteerAttendance);
  return (
    <form onSubmit={onSubmit} className="mt-2 space-y-1.5">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-col gap-1.5">
        <input name="registration" required placeholder="Reg. ID, email or phone" aria-label="Registration ID, email or phone" className={`${inputClass} mt-0 w-44 py-1.5 text-xs`} />
        <SubmitButton variant="ghost" pending={pending} className="self-start px-2.5 py-1.5 text-xs">
          <Link2 className="h-3.5 w-3.5" aria-hidden />
          Link
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
