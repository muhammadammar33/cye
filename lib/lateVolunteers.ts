import "server-only";
import { LATE_VOLUNTEERS } from "@/data/lateVolunteers";
import { VOLUNTEER_TEAMS } from "@/data/event";
import type { MatchedEntry, Registration } from "@/lib/volunteerAttendance";

export type LateStatus = "registered" | "check" | "not_registered" | "submitted";
export type LateVolunteer = {
  key: string;
  name: string;
  /** Line under the name given in the list, if any. */
  line?: string;
  /** Email given in the list, if any. */
  givenEmail: string;
  status: LateStatus;
  /** The matched registration (status "registered" or "submitted"). */
  registration: Registration | null;
  /** How it matched, e.g. "email" or "name". */
  via: string | null;
  /** Possible registrations when the name alone is not enough (status "check"). */
  candidates: Registration[];
  /** Team slug from the registration's role, when it is one of the six teams. */
  team: string | null;
};

const ALIASES: Record<string, string> = { m: "muhammad", mohammad: "muhammad", muhammed: "muhammad", mohammed: "muhammad", muhamad: "muhammad", mohd: "muhammad", syed: "", sayed: "", syeda: "" };
const tokens = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z\s]+/g, " ")
    .split(/\s+/)
    .map((t) => ALIASES[t] ?? t)
    .filter(Boolean);
/** "Salah Ud Din", "Salahuddin" and "salah-ud-din" all compare equal. */
const compact = (v: string) => tokens(v).join("");
/** Every word of the listed name is in the registered name ("Fatima Khan" in "Fatima Noor Khan"). */
const contains = (listed: string, registered: string) => {
  const lt = tokens(listed);
  const rt = tokens(registered);
  return lt.length > 0 && lt.every((w) => rt.some((r) => r === w || (w.length >= 5 && r.length >= 5 && (r.startsWith(w) || w.startsWith(r)))));
};
const slug = (v: string) => tokens(v).join("-");
export const lateTeamForRole = (role: string | null) => VOLUNTEER_TEAMS.find((t) => t.role === role)?.slug ?? null;

/**
 * Matches the late list to volunteer registrations: by the email given, else by the full name (one match only).
 * A partial or repeated name is left for an admin to check. People who have since filled the form are marked.
 */
export function matchLateVolunteers(regs: Registration[], attendance: MatchedEntry[]): LateVolunteer[] {
  const byEmail = new Map(regs.map((r) => [r.email.trim().toLowerCase(), r]));
  const attendedRegs = new Set(attendance.map((a) => a.registration?.id).filter(Boolean));
  const attendedEmails = new Set(attendance.map((a) => a.email));
  const attendedNames = new Set(attendance.map((a) => compact(a.name)));
  return LATE_VOLUNTEERS.map((p) => {
    const givenEmail = (p.email ?? "").trim().toLowerCase();
    let registration: Registration | null = null;
    let via: string | null = null;
    let candidates: Registration[] = [];
    if (givenEmail && byEmail.has(givenEmail)) {
      registration = byEmail.get(givenEmail)!;
      via = "email";
    } else {
      const exact = regs.filter((r) => compact(r.name) === compact(p.name));
      if (exact.length === 1) {
        registration = exact[0];
        via = "name";
      } else {
        candidates = exact.length ? exact : regs.filter((r) => contains(p.name, r.name));
      }
    }
    const submitted =
      (registration && attendedRegs.has(registration.id)) || (givenEmail && attendedEmails.has(givenEmail)) || attendedNames.has(compact(p.name));
    const status: LateStatus = submitted ? "submitted" : registration ? "registered" : candidates.length ? "check" : "not_registered";
    return { key: `late:${slug(p.name)}`, name: p.name, line: p.line, givenEmail, status, registration, via, candidates, team: lateTeamForRole(registration?.role ?? null) };
  });
}

export const LATE_STATUS_LABELS: Record<LateStatus, string> = {
  registered: "Registered",
  check: "Check: possible matches",
  not_registered: "Not registered",
  submitted: "Has now filled the form",
};
