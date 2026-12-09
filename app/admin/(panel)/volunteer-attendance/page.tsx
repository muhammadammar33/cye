import { Download, ExternalLink } from "lucide-react";
import { deleteVolunteerAttendance, setVolunteerAttendanceOpen, unlinkVolunteerAttendance } from "@/app/admin/volunteerAttendanceActions";
import { LinkAttendanceForm } from "@/components/admin/VolunteerAttendanceForms";
import { formatDate, PageHeader, StatusBadge } from "@/components/admin/StatusBadge";
import { ConfirmForm, inputClass } from "@/components/admin/ui";
import { VOLUNTEER_TEAMS } from "@/data/event";
import { getSettings } from "@/lib/content";
import { LATE_STATUS_LABELS, type LateStatus } from "@/lib/lateVolunteers";
import type { SubmissionStatus } from "@/lib/db/schema";
import { cn } from "@/lib/cn";
import { ATTENDANCE_VIEWS, loadAttendance, parseAttendanceFilters, teamNameForRole, VIEW_LABELS, type MatchedEntry } from "@/lib/volunteerAttendance";

const KIND_BADGE: Record<MatchedEntry["kind"], { label: string; className: string }> = {
  matched: { label: "Matched", className: "bg-emerald-100 text-emerald-800" },
  other_team: { label: "Matched · other team", className: "bg-amber-100 text-amber-800" },
  unmatched: { label: "Unmatched", className: "bg-red-100 text-red-700" },
};

/** Post-event volunteer attendance forms, matched against volunteer registrations (for certificates). */
export default async function VolunteerAttendanceAdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseAttendanceFilters(await searchParams);
  const [{ rows, missing, counts, teamCounts, total, registrations, late }, settings] = await Promise.all([loadAttendance(filters), getSettings()]);
  const open = settings.registration_open.volunteer_attendance;

  const link = (over: Partial<Record<"team" | "view" | "q", string>>) => {
    const sp = new URLSearchParams({ ...(filters.team && { team: filters.team }), ...(filters.view !== "all" && { view: filters.view }), ...(filters.q && { q: filters.q }), ...over });
    for (const [k, v] of [...sp]) if (!v || (k === "view" && v === "all")) sp.delete(k);
    const str = sp.toString();
    return `/admin/volunteer-attendance${str ? `?${str}` : ""}`;
  };
  const exportHref = link({}).replace("/admin/volunteer-attendance", "/admin/volunteer-attendance/export");
  const tab = (active: boolean) =>
    cn("rounded-full px-3.5 py-1.5 text-sm font-semibold transition", active ? "bg-cye-blue text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300");

  return (
    <>
      <PageHeader
        title="Volunteer attendance"
        description="Volunteers fill their team's form after the event. Each entry is matched to their volunteer registration by email or phone. Use these lists for certificates."
        actions={
          <>
            <a href="/volunteer-attendance" target="_blank" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <ExternalLink className="h-4 w-4" aria-hidden />
              Public forms
            </a>
            <a href={exportHref} className="inline-flex items-center gap-2 rounded-xl bg-grad-blue px-4 py-2 text-sm font-semibold text-white">
              <Download className="h-4 w-4" aria-hidden />
              Export CSV
            </a>
          </>
        }
      />

      <section className={cn("mb-6 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between", open ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white")}>
        <div className="text-sm">
          <p className={cn("font-bold", open ? "text-emerald-800" : "text-slate-700")}>
            The six attendance forms are {open ? "open" : "closed"}.
          </p>
          <p className="text-slate-500">
            {total} form {total === 1 ? "entry" : "entries"} · {registrations} volunteer registrations (excluding rejected and archived)
          </p>
        </div>
        <ConfirmForm action={setVolunteerAttendanceOpen.bind(null, !open)} message={open ? "Close all six volunteer attendance forms?" : "Open all six volunteer attendance forms?"}>
          <button type="submit" className={cn("rounded-xl px-4 py-2 text-sm font-semibold", open ? "bg-red-600 text-white hover:bg-red-700" : "bg-grad-orange text-white hover:brightness-110")}>
            {open ? "Close forms" : "Open forms"}
          </button>
        </ConfirmForm>
      </section>

      <details className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-bold text-cye-ink">
          Late list: {late.length} volunteers whose form was not saved{" "}
          <span className="font-normal text-slate-500">
            ({(["registered", "check", "not_registered", "submitted"] as LateStatus[]).map((st) => `${late.filter((p) => p.status === st).length} ${LATE_STATUS_LABELS[st].toLowerCase()}`).join(" · ")})
          </span>
        </summary>
        <p className="mt-2 text-xs text-slate-500">
          Matched to the volunteer registration form by the email given, else by full name. Everyone except &quot;Has now filled the form&quot; is in Certificates &gt; Volunteers; add a missing email there with Edit.
        </p>
        {(["registered", "check", "not_registered", "submitted"] as LateStatus[]).map((st) => {
          const list = late.filter((p) => p.status === st);
          if (!list.length) return null;
          return (
            <div key={st} className="mt-4">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                {LATE_STATUS_LABELS[st]} ({list.length})
              </p>
              <ul className="divide-y divide-slate-100 text-sm">
                {list.map((p) => (
                  <li key={p.key} className="py-1.5">
                    <b className="text-cye-ink">{p.name}</b>
                    {p.givenEmail ? <span className="text-slate-500"> · {p.givenEmail}</span> : null}
                    {p.registration ? (
                      <span className="text-slate-600">
                        {" "}→ Reg. #{p.registration.id}: {p.registration.name} · {p.registration.email} · {teamNameForRole(p.registration.role) || "no team"} (by {p.via})
                      </span>
                    ) : null}
                    {p.candidates.length ? (
                      <span className="block text-xs text-amber-800">
                        Possible: {p.candidates.slice(0, 6).map((c) => `#${c.id} ${c.name} <${c.email}> (${teamNameForRole(c.role) || "no team"})`).join(" · ")}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </details>

      <div className="mb-3 flex flex-wrap gap-2">
        <a href={link({ team: "" })} className={tab(!filters.team)}>
          All teams <span className="opacity-70">({total})</span>
        </a>
        {VOLUNTEER_TEAMS.map((t) => (
          <a key={t.slug} href={link({ team: t.slug })} className={tab(filters.team === t.slug)}>
            {t.name.replace(/^Volunteer /, "")} <span className="opacity-70">({teamCounts[t.slug] ?? 0})</span>
          </a>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1 rounded-2xl bg-slate-200/60 p-1">
          {ATTENDANCE_VIEWS.map((v) => (
            <a
              key={v}
              href={link({ view: v })}
              className={cn("rounded-xl px-3 py-1.5 text-sm font-semibold", filters.view === v ? "bg-white text-cye-blue shadow-sm" : "text-slate-600 hover:text-slate-900")}
            >
              {VIEW_LABELS[v]} <span className="tabular-nums opacity-70">{counts[v]}</span>
            </a>
          ))}
        </div>
        <form action="/admin/volunteer-attendance" className="flex gap-2">
          {filters.team ? <input type="hidden" name="team" value={filters.team} /> : null}
          {filters.view !== "all" ? <input type="hidden" name="view" value={filters.view} /> : null}
          <input name="q" defaultValue={filters.q} placeholder="Search name, email or phone" className={`${inputClass} mt-0 w-64`} />
          <button type="submit" className="rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Search
          </button>
        </form>
      </div>

      {filters.view === "missing" ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <p className="border-b border-slate-100 px-5 py-3 text-sm text-slate-500">
            Registered as volunteers{filters.team ? " for this team" : ""} but did not fill any attendance form (probably absent).
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Reg. #</th>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Email / phone</th>
                  <th className="px-4 py-2.5">Registered for</th>
                  <th className="px-4 py-2.5">Institution</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {missing.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 tabular-nums text-slate-500">
                      <a href={`/admin/submissions/${r.id}`} className="hover:underline">#{r.id}</a>
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-cye-ink">{r.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {r.email}
                      <br />
                      {r.phone}
                    </td>
                    <td className="px-4 py-2.5">{teamNameForRole(r.role)}</td>
                    <td className="px-4 py-2.5 text-slate-600">{r.institution}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={r.status as SubmissionStatus} />
                    </td>
                  </tr>
                ))}
                {!missing.length ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">Nobody here.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Form entry</th>
                  <th className="px-4 py-2.5">Team</th>
                  <th className="w-[24%] px-4 py-2.5">What they did</th>
                  <th className="px-4 py-2.5">Result</th>
                  <th className="px-4 py-2.5">Registration</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {rows.map((r) => {
                  const badge = KIND_BADGE[r.kind];
                  return (
                    <tr key={r.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-cye-ink">{r.name}</p>
                        <p className="text-slate-600">{r.email}</p>
                        <p className="text-slate-600">{r.phone}</p>
                        <p className="mt-1 text-xs text-slate-400">{formatDate(r.updatedAt)}</p>
                      </td>
                      <td className="px-4 py-3">{r.teamName.replace(/^Volunteer /, "")}</td>
                      <td className="whitespace-pre-line px-4 py-3 text-slate-700">{r.work}</td>
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold", badge.className)}>{badge.label}</span>
                        {r.via ? <p className="mt-1 text-xs text-slate-500">by {r.via}</p> : null}
                      </td>
                      <td className="px-4 py-3">
                        {r.registration ? (
                          <>
                            <a href={`/admin/submissions/${r.registration.id}`} className="font-semibold text-cye-blue hover:underline">
                              #{r.registration.id} {r.registration.name}
                            </a>
                            <p className="text-slate-600">{r.registration.email}</p>
                            <p className="text-slate-600">{r.registration.phone}</p>
                            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                              {teamNameForRole(r.registration.role)} <StatusBadge status={r.registration.status as SubmissionStatus} />
                            </p>
                            {r.via === "manual" ? (
                              <ConfirmForm action={unlinkVolunteerAttendance.bind(null, r.id)} message="Remove this manual link?">
                                <button type="submit" className="mt-1 text-xs font-semibold text-slate-500 underline hover:text-slate-800">
                                  Remove link
                                </button>
                              </ConfirmForm>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <p className="text-xs text-slate-500">No registration with this email or phone.</p>
                            <LinkAttendanceForm id={r.id} />
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ConfirmForm action={deleteVolunteerAttendance.bind(null, r.id)} message={`Delete ${r.name}'s attendance entry?`}>
                          <button type="submit" className="text-xs font-semibold text-red-600 hover:underline">
                            Delete
                          </button>
                        </ConfirmForm>
                      </td>
                    </tr>
                  );
                })}
                {!rows.length ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">No form entries yet.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
