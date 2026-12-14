import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq, inArray, isNull, like, notInArray, sql } from "drizzle-orm";
import { LATE_PARTICIPANTS } from "@/data/lateParticipants";
import { FOCAL_PERSONS, MEMBERSHIP_ORGS, VOLUNTEER_TEAMS, volunteerTeam } from "@/data/event";
import { TYPE_NAMES } from "@/lib/admin/labels";
import { CERTIFICATE_KINDS, type CertificateKind } from "@/lib/certificateKinds";
import { getSettings } from "@/lib/content";
import { requireDb, schema as s } from "@/lib/db";
import type { SubmissionType } from "@/lib/db/schema";
import { certificateEmail, sendEmailBatch } from "@/lib/email";
import { matchLateVolunteers } from "@/lib/lateVolunteers";
import { matchAttendance, volunteerRegistrations } from "@/lib/volunteerAttendance";
import { winnerCompetitions, winnerPeople } from "@/lib/winners";

export type Certificate = typeof s.certificates.$inferSelect;

/** Registration forms that can receive certificates (besides competitions and volunteers, which have their own lists). */
export const CERT_FORM_TYPES = ["visitor", "talent", "lawyers", "medical", "nasheed", "project", "startup", "ambassador", "membership"] as const satisfies readonly SubmissionType[];
type FormType = (typeof CERT_FORM_TYPES)[number];

/**
 * Who a list of certificates is for: one competition, the volunteers (all teams or one), or one registration form.
 * Written as a URL parameter: "competition:Hackathon", "volunteer", "volunteer:media", "form:visitor".
 */
export type CertSource =
  | { kind: "competition"; competition: string }
  | { kind: "volunteer"; team: string }
  | { kind: "form"; type: FormType }
  | { kind: "pass"; category: PassGroup }
  | { kind: "winners"; competition: string };

/** People with hand-issued passes (no registration form): the core event team and focal persons. */
export const PASS_GROUPS = { team: "Core Team", focal: "Focal Persons" } as const;
export type PassGroup = keyof typeof PASS_GROUPS;

export function parseSource(raw: string): CertSource | null {
  const [head, ...rest] = raw.split(":");
  const tail = rest.join(":");
  if (head === "competition" && tail) return { kind: "competition", competition: tail };
  if (head === "volunteer") return { kind: "volunteer", team: volunteerTeam(tail) ? tail : "" };
  if (head === "form" && (CERT_FORM_TYPES as readonly string[]).includes(tail)) return { kind: "form", type: tail as FormType };
  if (head === "pass" && tail in PASS_GROUPS) return { kind: "pass", category: tail as PassGroup };
  if (head === "winners") return { kind: "winners", competition: winnerCompetitions().some((c) => c.slug === tail) ? tail : "" };
  return null;
}
export const sourceParam = (src: CertSource) =>
  src.kind === "competition"
    ? `competition:${src.competition}`
    : src.kind === "volunteer"
      ? `volunteer${src.team ? `:${src.team}` : ""}`
      : src.kind === "pass"
        ? `pass:${src.category}`
        : src.kind === "winners"
          ? `winners${src.competition ? `:${src.competition}` : ""}`
          : `form:${src.type}`;
export function sourceLabel(src: CertSource) {
  if (src.kind === "competition") return src.competition;
  if (src.kind === "volunteer") return src.team ? (volunteerTeam(src.team)?.name ?? "Volunteers") : "All volunteers";
  if (src.kind === "pass") return PASS_GROUPS[src.category];
  if (src.kind === "winners") return src.competition ? `Winners · ${winnerCompetitions().find((c) => c.slug === src.competition)?.name}` : "All winners";
  return TYPE_NAMES[src.type];
}
/** Volunteers, the core team and focal persons get Appreciation; everyone else Participation (Achievement for winners). */
export const defaultKind = (src: CertSource): CertificateKind =>
  src.kind === "winners" ? "achievement" : src.kind === "volunteer" || src.kind === "pass" ? "appreciation" : "participation";

/** Focal persons from the website who get a certificate even without a Focal Person pass. */
const CERT_FOCAL_PERSONS = [
  { key: "project-exhibition", what: "Project Exhibition", name: FOCAL_PERSONS.projectExhibition.name },
  { key: "lawyers-conference", what: "Lawyers Conference", name: FOCAL_PERSONS.lawyersConference.name },
  { key: "medical-conference", what: "Medical Conference", name: FOCAL_PERSONS.medicalColleges.name },
];

/** Source keys of people an admin added by hand to a list, e.g. "manual:team:3f2a9c1d". */
export const manualPrefix = (group: PassGroup) => `manual:${group}:`;

/** The line under the name for a hand-issued pass: the team member's role, or "Focal Person · Robo War". */
function passLine(group: PassGroup, detail: string | null) {
  const d = (detail ?? "").trim();
  if (group === "focal") {
    const what = d.replace(/^focal person,?\s*/i, "").trim();
    return what ? `Focal Person · ${what}` : "Focal Person";
  }
  return d || "Core Team";
}

/** One person who can receive a certificate. */
export type Candidate = {
  key: string;
  name: string;
  email: string;
  /** Default line under the name. */
  line: string;
  /** Shown in the admin list only: team, institution, match result... */
  detail: string;
  status: string;
  /** University or college, as typed at registration (for the university filter). */
  institution?: string | null;
};

/** Folds an institution name like the Submissions filter: "COMSATS", " comsats " and "Comsats." count as one. */
export const institutionFold = (v: string | null | undefined) =>
  String(v ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[\s.,]+$/, "")
    .toLowerCase();

/** The universities in a certificate list, each labelled with its most common spelling, for the university filter. */
export function institutionOptionsFor(people: Candidate[]) {
  const groups = new Map<string, Map<string, number>>();
  for (const p of people) {
    const key = institutionFold(p.institution);
    if (!key) continue;
    const spellings = groups.get(key) ?? new Map<string, number>();
    const label = p.institution!.trim().replace(/\s+/g, " ");
    spellings.set(label, (spellings.get(label) ?? 0) + 1);
    groups.set(key, spellings);
  }
  return [...groups.entries()]
    .map(([key, spellings]) => ({
      key,
      label: [...spellings.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0],
      count: [...spellings.values()].reduce((a, b) => a + b, 0),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const ACTIVE = notInArray(s.submissions.status, ["rejected", "archived"]);
/** Competition certificates go only to registrations whose payment an admin has confirmed. */
const PAID = eq(s.submissions.paymentStatus, "Confirmed");

function formLine(type: FormType, subject: string | null, data: Record<string, unknown>) {
  switch (type) {
    case "visitor":
      return "Visitor";
    case "talent":
      return "Talent Tribute";
    case "lawyers":
      return "Lawyers Conference";
    case "medical":
      return "Medical Conference";
    case "nasheed":
      return "Nasheed Night";
    case "project":
      return subject ? `Project Exhibition · ${subject}` : "Project Exhibition";
    case "startup":
      return subject ? `Startup Arena · ${subject}` : "Startup Arena";
    case "ambassador":
      return "Campus Ambassador";
    case "membership": {
      const org = str(data.organization) || subject || "";
      return MEMBERSHIP_ORGS.some((o) => o.name === org) ? `${org} Member` : "Member";
    }
  }
}

/** Everyone in a source, one row per person (each competition team member separately). */
export async function candidatesFor(src: CertSource): Promise<Candidate[]> {
  const db = requireDb();
  if (src.kind === "volunteer") return (await volunteerCandidates()).filter((c) => !src.team || c.team === src.team);
  if (src.kind === "winners") return winnerPeople(src.competition);
  if (src.kind === "pass") {
    const [passes, manual] = await Promise.all([
      db
        .select()
        .from(s.passes)
        .where(and(eq(s.passes.category, src.category), isNull(s.passes.revokedAt)))
        .orderBy(asc(s.passes.name)),
      db.select().from(s.certificates).where(like(s.certificates.sourceKey, `${manualPrefix(src.category)}%`)).orderBy(asc(s.certificates.name)),
    ]);
    const out = new Map<string, Candidate>();
    for (const p of passes) {
      const email = p.email.trim().toLowerCase();
      const key = `pass:${src.category}:${email}:${p.name.trim().toLowerCase()}`;
      if (out.has(key)) continue;
      out.set(key, { key, name: p.name, email, line: passLine(src.category, p.detail), detail: [p.detail, p.code].filter(Boolean).join(" · "), status: p.checkedInAt ? "checked in" : "pass issued" });
    }
    for (const c of manual) {
      if (out.has(c.sourceKey)) continue;
      out.set(c.sourceKey, { key: c.sourceKey, name: c.name, email: c.email, line: c.line ?? "", detail: "Added by hand", status: "added" });
    }
    if (src.category === "focal") {
      // Focal persons named on the website, listed even without a pass (their email is added with Edit).
      const names = new Set([...out.values()].map((c) => c.name.trim().toLowerCase()));
      for (const f of CERT_FOCAL_PERSONS) {
        if (names.has(f.name.toLowerCase())) continue;
        const key = `focal:site:${f.key}`;
        out.set(key, { key, name: f.name, email: "", line: `Focal Person · ${f.what}`, detail: `Focal person, ${f.what}`, status: "No pass (add the email with Edit)" });
      }
    }
    return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
  }
  if (src.kind === "competition") {
    const subs = await db
      .select()
      .from(s.submissions)
      .where(and(eq(s.submissions.type, "competition"), eq(s.submissions.subject, src.competition), ACTIVE, PAID))
      .orderBy(asc(s.submissions.id));
    const out: Candidate[] = [];
    for (const sub of subs) {
      const d = (sub.data ?? {}) as Record<string, unknown>;
      const members = Array.isArray(d.members) ? (d.members as Record<string, unknown>[]) : [];
      const team = str(d.team);
      const choice = str(d.language) || str(d.artCategory);
      const line = [src.competition + (choice ? ` (${choice})` : ""), team].filter(Boolean).join(" · ");
      const seen = new Map<string, number>();
      for (const m of members) {
        const name = str(m.name);
        const email = str(m.email).toLowerCase();
        if (!name || !email) continue;
        const n = (seen.get(email) ?? 0) + 1;
        seen.set(email, n);
        out.push({
          key: `sub:${sub.id}:${email}${n > 1 ? `:${n}` : ""}`,
          name,
          email,
          line,
          detail: [team ? `Team ${team}` : `Reg. #${sub.id}`, str(m.institution)].filter(Boolean).join(" · "),
          institution: str(m.institution) || sub.institution,
          status: sub.status,
        });
      }
    }
    return [...out, ...lateParticipantCandidates({ competition: src.competition })];
  }
  const subs = await db
    .select()
    .from(s.submissions)
    .where(and(eq(s.submissions.type, src.type), ACTIVE))
    .orderBy(asc(s.submissions.name));
  const fromForms: Candidate[] = subs.map((sub) => ({
    key: `sub:${sub.id}:${sub.email.trim().toLowerCase()}`,
    name: sub.name,
    email: sub.email.trim().toLowerCase(),
    line: formLine(src.type, sub.subject, (sub.data ?? {}) as Record<string, unknown>),
    detail: [sub.institution, src.type === "project" || src.type === "startup" ? sub.subject : null].filter(Boolean).join(" · "),
    institution: sub.institution,
    status: sub.status,
  }));
  return [...fromForms, ...lateParticipantCandidates({ form: src.type })];
}

const lateSlug = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The late list (data/lateParticipants.ts) for one competition or form, as certificate candidates. */
function lateParticipantCandidates(where: { competition: string } | { form: FormType }): Candidate[] {
  const isComp = "competition" in where;
  const list = isComp ? where.competition : where.form;
  return LATE_PARTICIPANTS.filter((p) => (isComp ? p.competition === where.competition : p.form === where.form)).map((p) => ({
    key: `late:${isComp ? "comp" : "form"}:${lateSlug(list)}:${lateSlug(p.name)}`,
    name: p.name,
    email: (p.email ?? "").trim().toLowerCase(),
    line: p.line ?? (isComp ? where.competition : formLine(where.form, null, {})),
    detail: ["Late list", p.institution, p.detail].filter(Boolean).join(" · "),
    institution: p.institution ?? null,
    status: p.email ? "Late list" : "Late list: add the email with Edit",
  }));
}

/** Certificates already issued for these people, of one kind, by source key. */
export async function issuedFor(keys: string[], kind: CertificateKind) {
  if (!keys.length) return new Map<string, Certificate>();
  const rows: Certificate[] = [];
  for (let i = 0; i < keys.length; i += 1000) {
    rows.push(...(await requireDb().select().from(s.certificates).where(and(eq(s.certificates.kind, kind), inArray(s.certificates.sourceKey, keys.slice(i, i + 1000))))));
  }
  return new Map(rows.map((c) => [c.sourceKey, c]));
}

/** Competitions that have registrations (for the source picker), with the number of people in each. */
export async function competitionSources() {
  const rows = await requireDb()
    .select({ competition: s.submissions.subject, people: sql<number>`coalesce(sum(jsonb_array_length(case when jsonb_typeof(${s.submissions.data}->'members') = 'array' then ${s.submissions.data}->'members' else '[]'::jsonb end)), 0)::int` })
    .from(s.submissions)
    .where(and(eq(s.submissions.type, "competition"), ACTIVE, PAID))
    .groupBy(s.submissions.subject);
  const counts = new Map(rows.filter((r) => r.competition).map((r) => [r.competition!, r.people]));
  for (const p of LATE_PARTICIPANTS) if (p.competition) counts.set(p.competition, (counts.get(p.competition) ?? 0) + 1);
  return [...counts.entries()].map(([competition, people]) => ({ competition, people })).sort((a, b) => a.competition.localeCompare(b.competition));
}

export async function formSourceCounts() {
  const rows = await requireDb()
    .select({ type: s.submissions.type, n: sql<number>`count(*)::int` })
    .from(s.submissions)
    .where(and(inArray(s.submissions.type, [...CERT_FORM_TYPES]), ACTIVE))
    .groupBy(s.submissions.type);
  const counts = Object.fromEntries(rows.map((r) => [r.type, r.n])) as Partial<Record<FormType, number>>;
  for (const p of LATE_PARTICIPANTS) if (p.form) counts[p.form] = (counts[p.form] ?? 0) + 1;
  return counts;
}

export async function passSourceCounts() {
  const groups = Object.keys(PASS_GROUPS) as PassGroup[];
  const counts = await Promise.all(groups.map(async (g) => (await candidatesFor({ kind: "pass", category: g })).length));
  return Object.fromEntries(groups.map((g, i) => [g, counts[i]])) as Record<PassGroup, number>;
}

export async function volunteerSourceCounts() {
  const all = await volunteerCandidates();
  return { total: all.length, teams: VOLUNTEER_TEAMS.map((t) => ({ ...t, n: all.filter((c) => c.team === t.slug).length })) };
}

const volunteerLine = (slug: string | null, role?: string | null) => {
  const team = slug ? volunteerTeam(slug) : null;
  return team ? `Volunteer · ${team.name.replace(/^Volunteer /, "")} Team` : role ? `Volunteer · ${role}` : "Volunteer";
};

/**
 * Everyone who gets a volunteer certificate: each attendance form entry, plus the late list (volunteers whose form
 * was not saved) except those who have since filled the form. Registered late volunteers get their registration's
 * email and team; the others are listed without an email, to be added with Edit.
 */
async function volunteerCandidates(): Promise<(Candidate & { team: string | null })[]> {
  const [entries, regs] = await Promise.all([requireDb().select().from(s.volunteerAttendance).orderBy(asc(s.volunteerAttendance.name)), volunteerRegistrations()]);
  const RESULT = { matched: "Matched", other_team: "Matched · other team", unmatched: "Unmatched" };
  const attendance = matchAttendance(entries, regs);
  const fromForms = attendance.map((e) => ({
    key: `vol:${e.id}`,
    name: e.name,
    email: e.email,
    line: volunteerLine(e.team),
    detail: [volunteerTeam(e.team)?.name ?? e.team, e.registration?.institution].filter(Boolean).join(" · "),
    institution: e.registration?.institution ?? null,
    status: RESULT[e.kind],
    team: e.team as string | null,
  }));
  const late = matchLateVolunteers(regs, attendance)
    .filter((p) => p.status !== "submitted")
    .map((p) => {
      const reg = p.registration;
      const detail =
        p.status === "registered"
          ? `Late list · Reg. #${reg!.id} (${reg!.role ?? "no team"}), matched by ${p.via}${reg!.institution ? ` · ${reg!.institution}` : ""}`
          : p.status === "check"
            ? `Late list · possible: ${p.candidates
                .slice(0, 4)
                .map((c) => `${c.name} <${c.email}>`)
                .join(", ")}`
            : "Late list · not in volunteer registrations";
      return {
        key: p.key,
        institution: reg?.institution ?? null,
        name: reg?.name.trim() || p.name,
        email: reg?.email.trim().toLowerCase() || p.givenEmail,
        line: p.line ?? volunteerLine(p.team, reg?.role),
        detail,
        status: p.status === "registered" ? "Registered" : p.status === "check" ? "Check the name, then add the email with Edit" : "Not registered: add the email with Edit",
        team: p.team,
      };
    });
  return [...fromForms, ...late].sort((a, b) => a.name.localeCompare(b.name));
}

/** 128-bit random token in lowercase hex (public URLs are lowercased). */
const newToken = () => randomBytes(16).toString("hex");

/**
 * Creates or updates certificates for these people. A certificate that already exists keeps its token and any name
 * or line an admin edited, unless `line` is given (then every certificate gets that line).
 */
export async function issueCertificates(people: Candidate[], kind: CertificateKind, line?: string | null): Promise<Certificate[]> {
  if (!people.length) return [];
  const existing = await issuedFor(people.map((p) => p.key), kind);
  const db = requireDb();
  const out: Certificate[] = [];
  const fresh = people.filter((p) => !existing.has(p.key));
  for (let i = 0; i < fresh.length; i += 500) {
    const rows = await db
      .insert(s.certificates)
      .values(fresh.slice(i, i + 500).map((p) => ({ token: newToken(), sourceKey: p.key, kind, name: p.name, email: p.email, line: line ?? p.line })))
      .onConflictDoNothing()
      .returning();
    out.push(...rows);
  }
  for (const p of people) {
    const cert = existing.get(p.key);
    if (!cert) continue;
    // A winner not found in the registrations has no email of their own: keep the one an admin typed in.
    const next = { email: p.email || cert.email, ...(line !== undefined && line !== null ? { line } : {}) };
    if (next.email !== cert.email || (next.line !== undefined && next.line !== cert.line)) {
      const [row] = await db.update(s.certificates).set(next).where(eq(s.certificates.id, cert.id)).returning();
      out.push(row);
    } else out.push(cert);
  }
  return out;
}

/** Emails each certificate to its holder and records when. Returns how many were sent. */
export async function emailCertificates(list: Certificate[], origin: string) {
  if (!list.length) return 0;
  const settings = await getSettings();
  const ctx = { origin, social: settings.social_links };
  let sent = 0;
  for (let i = 0; i < list.length; i += 100) {
    const chunk = list.slice(i, i + 100);
    const ok = await sendEmailBatch(
      chunk.map((c) => ({
        to: c.email,
        subject: `Your Certificate of ${CERTIFICATE_KINDS[c.kind as CertificateKind]?.label ?? "Participation"} | Capital Youth Expo 2026`,
        html: certificateEmail(ctx, { name: c.name, kind: c.kind as CertificateKind, line: c.line, url: `${origin}/certificate/${c.token}` }),
        replyTo: settings.inboxes.info,
      })),
      { kind: "certificate", label: `${chunk.length} certificate${chunk.length === 1 ? "" : "s"}` },
    );
    if (ok) {
      await requireDb().update(s.certificates).set({ emailedAt: new Date() }).where(inArray(s.certificates.id, chunk.map((c) => c.id)));
      sent += chunk.length;
    }
    if (i + 100 < list.length) await new Promise((r) => setTimeout(r, 1000));
  }
  return sent;
}

export async function certificateByToken(token: string) {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const [cert] = await requireDb().select().from(s.certificates).where(eq(s.certificates.token, token)).limit(1);
  return cert ?? null;
}

/**
 * A competition participation certificate whose registration's payment is not confirmed (or was rejected or archived)
 * is cancelled: its link stops working. It works again if the payment is later confirmed.
 */
export async function isCertificateCancelled(cert: Certificate) {
  const id = cert.kind === "participation" ? /^sub:(\d+):/.exec(cert.sourceKey)?.[1] : undefined;
  if (!id) return false;
  const [sub] = await requireDb()
    .select({ type: s.submissions.type, status: s.submissions.status, payment: s.submissions.paymentStatus })
    .from(s.submissions)
    .where(eq(s.submissions.id, Number(id)))
    .limit(1);
  if (!sub || sub.type !== "competition") return false;
  return sub.payment !== "Confirmed" || sub.status === "rejected" || sub.status === "archived";
}

/** Competition certificates already emailed whose links are now cancelled (payment not confirmed). */
export async function cancelledCompetitionCertificates(competition: string) {
  const rows = await requireDb()
    .select({ name: s.certificates.name, email: s.certificates.email, emailedAt: s.certificates.emailedAt, payment: s.submissions.paymentStatus, status: s.submissions.status })
    .from(s.certificates)
    .innerJoin(s.submissions, sql`${s.certificates.sourceKey} like 'sub:' || ${s.submissions.id} || ':%'`)
    .where(
      and(
        eq(s.certificates.kind, "participation"),
        eq(s.submissions.type, "competition"),
        eq(s.submissions.subject, competition),
        sql`(${s.submissions.paymentStatus} is distinct from 'Confirmed' or ${s.submissions.status} in ('rejected', 'archived'))`,
      ),
    )
    .orderBy(asc(s.certificates.name));
  return rows;
}

export async function markCertificateViewed(id: number) {
  await requireDb().update(s.certificates).set({ viewedAt: new Date() }).where(and(eq(s.certificates.id, id), sql`${s.certificates.viewedAt} is null`));
}

/** Search text for a certificate row: "comsats" also finds rows that only say "CUI" (COMSATS University Islamabad). */
export function certificateSearchMatches(q: string, values: string[]) {
  if (!q) return true;
  const text = values.join(" ").toLowerCase();
  if (text.includes(q)) return true;
  return q === "comsats" && /\bcui\b/.test(text);
}
