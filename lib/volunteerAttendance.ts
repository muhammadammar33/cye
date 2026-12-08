import "server-only";
import { and, eq, notInArray } from "drizzle-orm";
import { z } from "zod";
import { requireDb, schema as s } from "@/lib/db";
import { VOLUNTEER_TEAMS, volunteerTeam } from "@/data/event";
import { matchLateVolunteers } from "@/lib/lateVolunteers";

/** The attendance form's fields. */
export const attendanceSchema = z.object({
  team: z.string().refine((slug) => !!volunteerTeam(slug), "Choose your team."),
  name: z.string().trim().min(1, "Enter your full name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email.").max(200),
  phone: z.string().trim().min(7, "Enter a valid phone number.").max(30),
  work: z.string().trim().min(3, "Tell us what you did at the event.").max(2000),
});

/** Last 10 digits, so 0336 1234567, +92 336 1234567 and 923361234567 compare equal. */
export function phoneKey(phone: string | null | undefined) {
  const digits = String(phone ?? "").replace(/\D/g, "");
  return digits.length >= 7 ? digits.slice(-10) : "";
}

export type Registration = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string | null;
  status: string;
  institution: string | null;
};
export type AttendanceEntry = typeof s.volunteerAttendance.$inferSelect;
export type MatchKind = "matched" | "other_team" | "unmatched";
export type MatchedEntry = AttendanceEntry & {
  teamName: string;
  registration: Registration | null;
  kind: MatchKind;
  /** How it was matched: "email", "phone", "email + phone" or "manual". */
  via: string | null;
};

/** Volunteer registrations that count: everything except rejected and archived (spam) ones. */
export async function volunteerRegistrations(): Promise<Registration[]> {
  return requireDb()
    .select({
      id: s.submissions.id,
      name: s.submissions.name,
      email: s.submissions.email,
      phone: s.submissions.phone,
      role: s.submissions.subject,
      status: s.submissions.status,
      institution: s.submissions.institution,
    })
    .from(s.submissions)
    .where(and(eq(s.submissions.type, "volunteer"), notInArray(s.submissions.status, ["rejected", "archived"])));
}

/**
 * Matches every attendance entry to a volunteer registration: the one an admin linked by hand, else one with the
 * same email, else one with the same phone. Done on each view, so edits to registrations are picked up.
 */
export function matchAttendance(entries: AttendanceEntry[], regs: Registration[]): MatchedEntry[] {
  const byId = new Map(regs.map((r) => [r.id, r]));
  const byEmail = new Map<string, Registration>();
  const byPhone = new Map<string, Registration>();
  for (const r of regs) {
    const email = r.email.trim().toLowerCase();
    if (email && !byEmail.has(email)) byEmail.set(email, r);
    const phone = phoneKey(r.phone);
    if (phone && !byPhone.has(phone)) byPhone.set(phone, r);
  }
  return entries.map((entry) => {
    const team = volunteerTeam(entry.team);
    let registration: Registration | null = null;
    let via: string | null = null;
    if (entry.submissionId && byId.has(entry.submissionId)) {
      registration = byId.get(entry.submissionId)!;
      via = "manual";
    } else {
      const e = byEmail.get(entry.email);
      const p = byPhone.get(phoneKey(entry.phone));
      registration = e ?? p ?? null;
      via = e && p && e.id === p.id ? "email + phone" : e ? "email" : p ? "phone" : null;
    }
    const kind: MatchKind = !registration ? "unmatched" : team && registration.role !== team.role ? "other_team" : "matched";
    return { ...entry, teamName: team?.name ?? entry.team, registration, kind, via };
  });
}

export const teamNameForRole = (role: string | null) => VOLUNTEER_TEAMS.find((t) => t.role === role)?.name ?? role ?? "";

export const ATTENDANCE_VIEWS = ["all", "matched", "unmatched", "missing"] as const;
export type AttendanceView = (typeof ATTENDANCE_VIEWS)[number];
export const VIEW_LABELS: Record<AttendanceView, string> = {
  all: "All form entries",
  matched: "Matched",
  unmatched: "Unmatched",
  missing: "Registered, no form",
};

export type AttendanceFilters = { team: string; view: AttendanceView; q: string };

export function parseAttendanceFilters(params: Record<string, string | string[] | undefined>): AttendanceFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  };
  const team = volunteerTeam(one("team")) ? one("team") : "";
  const view = (ATTENDANCE_VIEWS as readonly string[]).includes(one("view")) ? (one("view") as AttendanceView) : "all";
  return { team, view, q: one("q").slice(0, 100) };
}

/** Everything the admin page and the CSV export show, for one set of filters. */
export async function loadAttendance(filters: AttendanceFilters) {
  const [entries, regs] = await Promise.all([
    requireDb().select().from(s.volunteerAttendance).orderBy(s.volunteerAttendance.createdAt),
    volunteerRegistrations(),
  ]);
  const matched = matchAttendance(entries, regs);
  const team = volunteerTeam(filters.team);
  const needle = filters.q.toLowerCase();
  const needlePhone = phoneKey(filters.q);
  const hit = (name: string, email: string, phone: string | null) =>
    !needle || name.toLowerCase().includes(needle) || email.toLowerCase().includes(needle) || (!!needlePhone && phoneKey(phone).includes(needlePhone));

  // Registrations with no attendance entry in any team.
  const attendedIds = new Set(matched.map((m) => m.registration?.id).filter(Boolean));
  const missingAll = regs.filter((r) => !attendedIds.has(r.id));

  const inTeam = matched.filter((m) => !team || m.team === team.slug);
  const missingInTeam = missingAll.filter((r) => !team || r.role === team.role);
  const counts: Record<AttendanceView, number> = {
    all: inTeam.length,
    matched: inTeam.filter((m) => m.kind !== "unmatched").length,
    unmatched: inTeam.filter((m) => m.kind === "unmatched").length,
    missing: missingInTeam.length,
  };
  const teamCounts = Object.fromEntries(VOLUNTEER_TEAMS.map((t) => [t.slug, matched.filter((m) => m.team === t.slug).length]));

  const rows = inTeam
    .filter((m) => (filters.view === "matched" ? m.kind !== "unmatched" : filters.view === "unmatched" ? m.kind === "unmatched" : true))
    .filter((m) => hit(m.name, m.email, m.phone))
    .reverse();
  const missing = missingInTeam.filter((r) => hit(r.name, r.email, r.phone)).sort((a, b) => a.name.localeCompare(b.name));
  return { rows, missing, counts, teamCounts, total: matched.length, registrations: regs.length, late: matchLateVolunteers(regs, matched) };
}

/** Finds a volunteer registration by its ID, email or phone, for linking an unmatched entry by hand. */
export async function findRegistration(query: string): Promise<Registration | null> {
  const q = query.trim().replace(/^#/, "");
  if (!q) return null;
  const regs = await volunteerRegistrations();
  if (/^\d{1,9}$/.test(q)) {
    const byId = regs.find((r) => r.id === Number(q));
    if (byId) return byId;
  }
  const email = q.toLowerCase();
  const phone = phoneKey(q);
  return regs.find((r) => r.email.trim().toLowerCase() === email) ?? (phone ? regs.find((r) => phoneKey(r.phone) === phone) : undefined) ?? null;
}
