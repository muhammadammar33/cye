import type { NextRequest } from "next/server";
import { volunteerTeam } from "@/data/event";
import { requireAdmin } from "@/lib/auth";
import { loadAttendance, parseAttendanceFilters, teamNameForRole } from "@/lib/volunteerAttendance";

const cell = (value: unknown) => {
  const text = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};
const RESULT = { matched: "Matched", other_team: "Matched (other team)", unmatched: "Unmatched" };

/** CSV of the Volunteer attendance page's current list (same team, view and search). */
export async function GET(req: NextRequest) {
  await requireAdmin();
  const filters = parseAttendanceFilters(Object.fromEntries(req.nextUrl.searchParams));
  const { rows, missing } = await loadAttendance(filters);
  let header: string[];
  let lines: unknown[][];
  if (filters.view === "missing") {
    header = ["registration id", "name", "email", "phone", "registered for", "institution", "status"];
    lines = missing.map((r) => [r.id, r.name, r.email, r.phone, teamNameForRole(r.role), r.institution, r.status]);
  } else {
    header = ["name", "email", "phone", "team", "what they did", "result", "matched by", "registration id", "registered name", "registered email", "registered phone", "registered for", "institution", "registration status", "submitted"];
    lines = rows.map((r) => [
      r.name, r.email, r.phone, r.teamName, r.work, RESULT[r.kind], r.via,
      r.registration?.id, r.registration?.name, r.registration?.email, r.registration?.phone, r.registration ? teamNameForRole(r.registration.role) : "", r.registration?.institution, r.registration?.status,
      r.updatedAt.toISOString(),
    ]);
  }
  const team = volunteerTeam(filters.team);
  const name = `cye-volunteer-attendance${team ? `-${team.slug}` : ""}-${filters.view}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(`﻿${[header.map(cell).join(","), ...lines.map((l) => l.map(cell).join(","))].join("\r\n")}`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` },
  });
}
