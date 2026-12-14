import { Award, Download } from "lucide-react";
import { AddCertificatePerson } from "@/components/admin/AddCertificatePerson";
import { CertificateTable, type CertRow } from "@/components/admin/CertificateTable";
import { UniversityFilter } from "@/components/admin/SubmissionFilters";
import { PageHeader } from "@/components/admin/StatusBadge";
import { inputClass } from "@/components/admin/ui";
import { TYPE_NAMES } from "@/lib/admin/labels";
import { CERTIFICATE_KIND_KEYS, CERTIFICATE_KINDS, isCertificateKind, type CertificateKind } from "@/lib/certificateKinds";
import {
  candidatesFor,
  CERT_FORM_TYPES,
  competitionSources,
  defaultKind,
  formSourceCounts,
  issuedFor,
  PASS_GROUPS,
  passSourceCounts,
  parseSource,
  sourceLabel,
  cancelledCompetitionCertificates,
  certificateSearchMatches,
  institutionFold,
  institutionOptionsFor,
  sourceParam,
  volunteerSourceCounts,
} from "@/lib/certificates";
import { cn } from "@/lib/cn";
import { winnerCompetitions } from "@/lib/winners";

/** Certificates: pick a list (a competition, the volunteers or a registration form), then preview, edit and email. */
export default async function CertificatesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  const src = parseSource(one(params.source));
  const kind: CertificateKind = isCertificateKind(one(params.kind)) ? (one(params.kind) as CertificateKind) : src ? defaultKind(src) : "participation";
  const q = one(params.q).slice(0, 100).toLowerCase();
  const sent = one(params.sent);
  const uni = [...new Set((Array.isArray(params.uni) ? params.uni : params.uni ? [params.uni] : []).map((u) => u.trim().toLowerCase()).filter(Boolean))].slice(0, 200);

  const [competitions, forms, volunteers, passGroups] = await Promise.all([competitionSources(), formSourceCounts(), volunteerSourceCounts(), passSourceCounts()]);
  const cancelled = src?.kind === "competition" ? await cancelledCompetitionCertificates(src.competition) : [];

  const link = (over: Record<string, string>) => {
    const { uni: uniOver, ...rest } = over;
    const sp = new URLSearchParams({ ...(src && { source: sourceParam(src) }), ...(kind && { kind }), ...(q && { q }), ...(sent && { sent }), ...rest });
    // Picking another list ("uni" set to "") clears the university filter; tabs and filters keep it.
    if (uniOver === undefined) for (const u of uni) sp.append("uni", u);
    for (const [k, v] of [...sp]) if (!v) sp.delete(k);
    return `/admin/certificates?${sp}`;
  };
  const chip = (active: boolean) =>
    cn("rounded-full px-3 py-1.5 text-sm font-semibold transition", active ? "bg-cye-blue text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300");
  const current = src ? sourceParam(src) : "";

  let rows: CertRow[] = [];
  let universities: ReturnType<typeof institutionOptionsFor> = [];
  let total = 0;
  let sentCount = 0;
  let viewed = 0;
  let unsent = 0;
  if (src) {
    const people = await candidatesFor(src);
    const issued = await issuedFor(people.map((p) => p.key), kind);
    const all = people.map((p) => {
      const c = issued.get(p.key);
      return {
        ...p,
        cert: c ? { name: c.name, email: c.email, line: c.line, token: c.token, emailedAt: c.emailedAt?.toISOString() ?? null, viewedAt: c.viewedAt?.toISOString() ?? null } : null,
      };
    });
    total = all.length;
    sentCount = all.filter((r) => r.cert?.emailedAt).length;
    viewed = all.filter((r) => r.cert?.viewedAt).length;
    unsent = total - sentCount;
    rows = all
      .filter((r) => (sent === "yes" ? r.cert?.emailedAt : sent === "no" ? !r.cert?.emailedAt : true))
      .filter((r) => !uni.length || uni.includes(institutionFold(r.institution)))
      .filter((r) => certificateSearchMatches(q, [r.name, r.email, r.line, r.detail, r.cert?.name ?? ""]));
    universities = institutionOptionsFor(people);
  }

  return (
    <>
      <PageHeader
        title="Certificates"
        description="Pick a list, check the names, then email each person a link to their certificate (they can view it and download it as a PDF). Nothing is sent until you click Send."
      />

      <section className="mb-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">Winners (Certificates of Achievement)</p>
          <div className="flex flex-wrap gap-2">
            <a href={link({ source: "winners", kind: "", q: "", sent: "", uni: "" })} className={chip(current === "winners")}>
              All winners
            </a>
            {winnerCompetitions().map((c) => (
              <a key={c.slug} href={link({ source: `winners:${c.slug}`, kind: "", q: "", sent: "", uni: "" })} className={chip(current === `winners:${c.slug}`)}>
                {c.name}
              </a>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">Competitions (payment verified)</p>
          <div className="flex flex-wrap gap-2">
            {competitions.map((c) => (
              <a key={c.competition} href={link({ source: `competition:${c.competition}`, kind: "", q: "", sent: "", uni: "" })} className={chip(current === `competition:${c.competition}`)}>
                {c.competition} <span className="opacity-70">({c.people})</span>
              </a>
            ))}
            {!competitions.length ? <span className="text-sm text-slate-400">No competition registrations.</span> : null}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">Core team &amp; focal persons (from their passes)</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PASS_GROUPS) as (keyof typeof PASS_GROUPS)[]).map((g) => (
              <a key={g} href={link({ source: `pass:${g}`, kind: "", q: "", sent: "", uni: "" })} className={chip(current === `pass:${g}`)}>
                {PASS_GROUPS[g]} <span className="opacity-70">({passGroups[g]})</span>
              </a>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">Volunteers (from the attendance forms)</p>
          <div className="flex flex-wrap gap-2">
            <a href={link({ source: "volunteer", kind: "", q: "", sent: "", uni: "" })} className={chip(current === "volunteer")}>
              All volunteers <span className="opacity-70">({volunteers.total})</span>
            </a>
            {volunteers.teams.map((t) => (
              <a key={t.slug} href={link({ source: `volunteer:${t.slug}`, kind: "", q: "", sent: "", uni: "" })} className={chip(current === `volunteer:${t.slug}`)}>
                {t.name.replace(/^Volunteer /, "")} <span className="opacity-70">({t.n})</span>
              </a>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">Other registrations</p>
          <div className="flex flex-wrap gap-2">
            {CERT_FORM_TYPES.map((t) => (
              <a key={t} href={link({ source: `form:${t}`, kind: "", q: "", sent: "", uni: "" })} className={chip(current === `form:${t}`)}>
                {TYPE_NAMES[t]} <span className="opacity-70">({forms[t] ?? 0})</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {src ? (
        <>
          {cancelled.length ? (
            <details className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <summary className="cursor-pointer font-semibold">
                {cancelled.length} certificate {cancelled.length === 1 ? "link" : "links"} cancelled: payment not verified
              </summary>
              <p className="mt-2 text-xs text-red-800">These links now show &quot;no longer valid&quot;. A link works again if that team&apos;s payment is set to Confirmed.</p>
              <ul className="mt-2 space-y-1">
                {cancelled.map((c) => (
                  <li key={`${c.email}-${c.name}`}>
                    <b>{c.name}</b> · {c.email} · {c.emailedAt ? "was emailed" : "not emailed"} · Payment: {c.payment ?? "not checked"}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-heading text-xl font-black text-cye-blue">{sourceLabel(src)}</h2>
              <p className="text-sm text-slate-500">
                {total} {total === 1 ? "person" : "people"} · {sentCount} sent · {viewed} opened
              </p>
              {src.kind === "competition" ? <p className="text-xs text-slate-500">Only teams whose payment is verified (Payment: Confirmed) are listed.</p> : null}
            </div>
            <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-slate-200/60 p-1">
              {CERTIFICATE_KIND_KEYS.map((k) => (
                <a key={k} href={link({ kind: k })} className={cn("rounded-xl px-3 py-1.5 text-sm font-semibold", kind === k ? "bg-white text-cye-blue shadow-sm" : "text-slate-600 hover:text-slate-900")}>
                  {CERTIFICATE_KINDS[k].label}
                </a>
              ))}
            </div>
          </div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1 text-sm">
              {[
                ["", "Everyone"],
                ["no", "Not sent"],
                ["yes", "Sent"],
              ].map(([v, label]) => (
                <a key={v} href={link({ sent: v })} className={chip(sent === v)}>
                  {label}
                </a>
              ))}
            </div>
            <form action="/admin/certificates" className="flex gap-2">
              <input type="hidden" name="source" value={current} />
              <input type="hidden" name="kind" value={kind} />
              {sent ? <input type="hidden" name="sent" value={sent} /> : null}
              {universities.length ? (
                <div className="w-64 [&>div>button]:mt-0">
                  <UniversityFilter key={uni.join("|")} options={universities} selected={uni} />
                </div>
              ) : null}
              <input name="q" defaultValue={q} placeholder="Search name, email, team, university" className={`${inputClass} mt-0 w-64`} />
              <button type="submit" className="rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Search
              </button>
            </form>
            <a
              href={`/admin/certificates/export?${new URLSearchParams([["source", current], ["kind", kind], ...(q ? [["q", q]] : []), ...(sent ? [["sent", sent]] : []), ...uni.map((u) => ["uni", u])])}`}
              title="CSV of this list with each certificate link. Creates links for anyone who doesn't have one yet (nothing is emailed)."
              className="inline-flex items-center gap-2 rounded-xl bg-grad-blue px-4 py-2 text-sm font-semibold text-white"
            >
              <Download className="h-4 w-4" aria-hidden />
              Export with links
            </a>
          </div>
          <p className="mb-3 text-xs text-slate-500">
            Sending the <strong>{CERTIFICATE_KINDS[kind].label}</strong> certificate. A person can get one of each type (e.g. Participation and Achievement for a winning team).
          </p>
          {src.kind === "pass" ? (
            <AddCertificatePerson source={current} kind={kind} linePlaceholder={src.category === "focal" ? "e.g. Focal Person · Robo War" : "e.g. Director Operations"} />
          ) : null}
          <CertificateTable key={`${current}|${kind}`} rows={rows} source={current} kind={kind} kindLabel={CERTIFICATE_KINDS[kind].label} unsent={unsent} />
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          <Award className="mx-auto h-8 w-8 text-cye-orange" aria-hidden />
          <p className="mt-3 font-semibold text-slate-700">Choose a competition, volunteer team or registration form above.</p>
          <p className="mt-1 text-sm">
            <a href="/admin/certificate-preview?name=Participant%20Name&line=Hackathon" target="_blank" className="font-semibold text-cye-blue hover:underline">
              See a sample certificate
            </a>
          </p>
        </div>
      )}
    </>
  );
}
