import { count, desc, eq } from "drizzle-orm";
import { Download } from "lucide-react";
import Link from "next/link";
import { bulkSetPreEvent, bulkSetStatus } from "@/app/admin/actions";
import { formatDate, PageHeader, StatusBadge } from "@/components/admin/StatusBadge";
import { inputClass, SubmitButton } from "@/components/admin/ui";
import { PAYMENT_STATUSES, PRE_EVENT_LABELS, PRE_EVENT_RESULTS, STATUS_LABELS, TYPE_NAMES } from "@/lib/admin/labels";
import { competitionOptions, couponOptions, filterQuery, institutionOptions, membershipOptions, parseFilters, whereFor } from "@/lib/admin/submissionQuery";
import { GenderSelect, PaymentSelect, PreEventSelect, UniversityFilter } from "@/components/admin/SubmissionFilters";
import { SelectAllCheckbox, SelectAllMatching } from "@/components/admin/BulkSelect";
import { GENDERS } from "@/data/event";
import { requireDb, schema as s } from "@/lib/db";
import { SUBMISSION_STATUSES, SUBMISSION_TYPES } from "@/lib/db/schema";

const PAGE_SIZE = 25;

export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const page = Math.max(1, Number(params.page) || 1);
  const db = requireDb();
  const where = whereFor(filters);
  const showMembership = filters.type === "membership" || Boolean(filters.org);
  const [rows, [{ total }], universities, preEventComps, competitions, coupons, memberships] = await Promise.all([
    db.select().from(s.submissions).where(where).orderBy(desc(s.submissions.createdAt)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(s.submissions).where(where),
    institutionOptions(filters.type),
    db.select({ name: s.competitions.name }).from(s.competitions).where(eq(s.competitions.preEvent, true)),
    competitionOptions(),
    couponOptions(),
    showMembership ? membershipOptions() : Promise.resolve([]),
  ]);
  const membershipTotal = memberships.reduce((n, m) => n + m.count, 0);
  const couponTotal = coupons.reduce((n, c) => n + c.count, 0);
  // Competitions that shortlist at campus pre-events show a Pre-event column picker.
  const preEvent = new Set(preEventComps.map((c) => c.name));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader
        title={filters.org ? `Memberships · ${filters.org}` : filters.coupon ? (filters.coupon === "any" ? "Coupon registrations" : `Coupon ${filters.coupon}`) : (filters.comp ?? (filters.type ? TYPE_NAMES[filters.type] : "All submissions"))}
        description={`${total.toLocaleString()} result${total === 1 ? "" : "s"}`}
        actions={
          <a href={`/admin/submissions/export${filterQuery(filters)}`} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <Download className="h-4 w-4" aria-hidden />
            Export CSV
          </a>
        }
      />

      {showMembership ? (
        <nav className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Membership registrations by organization">
          {[{ name: undefined as string | undefined, label: "All memberships", count: membershipTotal }, ...memberships.map((m) => ({ name: m.name as string | undefined, label: m.name, count: m.count }))].map((card) => {
            const active = filters.org === card.name;
            return (
              <Link
                key={card.label}
                href={`/admin/submissions${filterQuery({ ...filters, type: "membership", org: card.name })}`}
                aria-current={active ? "page" : undefined}
                className={`rounded-2xl border p-4 shadow-sm transition ${active ? "border-cye-orange bg-orange-50" : "border-slate-200 bg-white hover:border-cye-orange/50"}`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{card.label}</p>
                <p className="mt-1 font-heading text-3xl font-extrabold text-cye-blue">{card.count.toLocaleString()}</p>
                <p className="text-xs text-slate-500">registration{card.count === 1 ? "" : "s"}</p>
              </Link>
            );
          })}
        </nav>
      ) : null}

      <form className="mb-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <select name="type" defaultValue={filters.type ?? ""} className={inputClass} aria-label="Form">
          <option value="">All forms</option>
          {SUBMISSION_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_NAMES[t]}
            </option>
          ))}
        </select>
        {showMembership ? (
          <select name="org" defaultValue={filters.org ?? ""} className={inputClass} aria-label="Membership organization">
            <option value="">Any organization ({membershipTotal})</option>
            {memberships.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name} ({m.count})
              </option>
            ))}
          </select>
        ) : null}
        <select name="comp" defaultValue={filters.comp ?? ""} className={inputClass} aria-label="Competition">
          <option value="">Any competition</option>
          {competitions.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.count})
            </option>
          ))}
          {filters.comp && !competitions.some((c) => c.name === filters.comp) ? <option value={filters.comp}>{filters.comp} (0)</option> : null}
        </select>
        <select name="coupon" defaultValue={filters.coupon ?? ""} className={inputClass} aria-label="Coupon">
          <option value="">Any coupon</option>
          <option value="any">Used a coupon ({couponTotal})</option>
          {coupons.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code}
              {c.name ? ` · ${c.name}` : ""} ({c.count})
            </option>
          ))}
          {filters.coupon && filters.coupon !== "any" && !coupons.some((c) => c.code === filters.coupon) ? <option value={filters.coupon}>{filters.coupon} (0)</option> : null}
        </select>
        <select name="status" defaultValue={filters.status ?? ""} className={inputClass} aria-label="Status">
          <option value="">Any status</option>
          {SUBMISSION_STATUSES.map((st) => (
            <option key={st} value={st}>
              {STATUS_LABELS[st]}
            </option>
          ))}
        </select>
        <select name="gender" defaultValue={filters.gender ?? ""} className={inputClass} aria-label="Gender">
          <option value="">Any gender</option>
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
          <option value="none">Not set</option>
        </select>
        <select name="payment" defaultValue={filters.payment ?? ""} className={inputClass} aria-label="Payment verification">
          <option value="">Any payment</option>
          {PAYMENT_STATUSES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
          <option value="none">Not checked</option>
        </select>
        <select name="pre" defaultValue={filters.pre ?? ""} className={inputClass} aria-label="Pre-event result">
          <option value="">Any pre-event</option>
          <option value="pending">Pending</option>
          {PRE_EVENT_RESULTS.map((r) => (
            <option key={r} value={r}>
              {PRE_EVENT_LABELS[r]}
            </option>
          ))}
          <option value="has_absent">Some members absent</option>
        </select>
        <div>
          <UniversityFilter key={(filters.uni ?? []).join("|")} options={universities} selected={filters.uni ?? []} />
        </div>
        <input name="q" defaultValue={filters.q ?? ""} placeholder="Search name, email, phone, institution..." className={inputClass} aria-label="Search" />
        <button type="submit" className="mt-1.5 rounded-xl bg-grad-blue px-5 py-2 text-sm font-semibold text-white">
          Filter
        </button>
      </form>

      <form action={bulkSetStatus}>
        <SelectAllMatching matching={total} filters={filterQuery(filters)} />
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <SelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Pre-event</th>
                <th className="px-4 py-3">Form</th>
                <th className="px-4 py-3">About</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    No submissions match these filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <input type="checkbox" name="ids" value={row.id} aria-label={`Select ${row.name}`} className="h-4 w-4 accent-cye-orange" />
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/submissions/${row.id}`} className="font-semibold text-cye-blue hover:underline">
                        {row.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {row.email}
                        {row.phone ? ` · ${row.phone}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {row.type === "sponsor" || row.type === "contact" ? <span className="text-xs text-slate-300">n/a</span> : <GenderSelect id={row.id} value={row.gender} name={row.name} />}
                    </td>
                    <td className="px-4 py-3">
                      {row.type === "competition" ? <PaymentSelect id={row.id} value={row.paymentStatus} name={row.name} /> : <span className="text-xs text-slate-300">n/a</span>}
                      {row.type === "competition" && typeof row.data?.coupon === "string" ? (
                        <span title={`Coupon ${row.data.coupon}: pays ${String(row.data.fee ?? "")}`} className="mt-1 block w-fit whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                          Coupon −{String(row.data.couponDiscount ?? "10%")} · {row.data.coupon}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {row.type === "competition" && preEvent.has(row.subject ?? "") ? (
                        <>
                          <PreEventSelect id={row.id} value={row.preEventResult} name={row.name} />
                          {row.preEventAbsent?.length ? (
                            <span className="mt-1 block text-[11px] font-semibold text-amber-700">
                              {row.preEventAbsent.length} member{row.preEventAbsent.length === 1 ? "" : "s"} absent
                            </span>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-xs text-slate-300">n/a</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{TYPE_NAMES[row.type]}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.subject}
                      {typeof row.data.language === "string" ? <span className="text-slate-400"> · {row.data.language}</span> : null}
                      {typeof row.data.artCategory === "string" ? <span className="text-slate-400"> · {row.data.artCategory}</span> : null}
                      {row.data.paymentSlip ? (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Slip</span>
                      ) : null}
                      {row.data.resultCard ? (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Result card</span>
                      ) : null}
                      {typeof row.data.source === "string" ? (
                        <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">via {row.data.source}</span>
                      ) : null}
                      {row.institution && row.institution !== row.subject ? <p className="text-xs text-slate-400">{row.institution}</p> : null}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">{formatDate(row.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {rows.length ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <span className="text-sm text-slate-600">Selected:</span>
            <select name="bulkStatus" defaultValue="in_review" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" aria-label="New status">
              {SUBMISSION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  Mark as {STATUS_LABELS[st].toLowerCase()}
                </option>
              ))}
            </select>
            <SubmitButton variant="ghost">Apply</SubmitButton>
            {preEvent.size ? (
              <>
                <span className="ml-2 text-sm text-slate-400">|</span>
                <select name="bulkPreEvent" defaultValue="not_qualified" className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm" aria-label="Pre-event result">
                  {PRE_EVENT_RESULTS.map((r) => (
                    <option key={r} value={r}>
                      Pre-event: {PRE_EVENT_LABELS[r]}
                    </option>
                  ))}
                  <option value="pending">Pre-event: Pending</option>
                </select>
                <button type="submit" formAction={bulkSetPreEvent} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  Set result
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </form>

      {pages > 1 ? (
        <nav className="mt-6 flex items-center justify-center gap-2 text-sm" aria-label="Pagination">
          {page > 1 ? (
            <Link href={`/admin/submissions${filterQuery(filters, { page: page - 1 })}`} className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold">
              Previous
            </Link>
          ) : null}
          <span className="text-slate-500">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={`/admin/submissions${filterQuery(filters, { page: page + 1 })}`} className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold">
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
