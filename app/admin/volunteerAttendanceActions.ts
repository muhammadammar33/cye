"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import type { ActionState } from "@/app/admin/actions";
import { volunteerTeam } from "@/data/event";
import { logActivity } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_TAG, getSettings } from "@/lib/content";
import { requireDb, schema as s } from "@/lib/db";
import { findRegistration } from "@/lib/volunteerAttendance";

const PAGE = "/admin/volunteer-attendance";

/** Opens or closes all six volunteer attendance forms on the website. */
export async function setVolunteerAttendanceOpen(open: boolean) {
  const me = await requireAdmin();
  const database = requireDb();
  const { registration_open } = await getSettings();
  const value = { ...registration_open, volunteer_attendance: open };
  await database.insert(s.settings).values({ key: "registration_open", value }).onConflictDoUpdate({ target: s.settings.key, set: { value } });
  await logActivity(me, open ? "Opened volunteer attendance forms" : "Closed volunteer attendance forms");
  updateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
}

/** Links an attendance entry to a volunteer registration found by ID, email or phone. */
export async function linkVolunteerAttendance(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const id = Number(form.get("id"));
  const query = String(form.get("registration") ?? "");
  const reg = await findRegistration(query);
  if (!reg) return { error: `No volunteer registration found for "${query.trim()}". Enter its ID, email or phone.` };
  const database = requireDb();
  const [entry] = await database.update(s.volunteerAttendance).set({ submissionId: reg.id }).where(eq(s.volunteerAttendance.id, id)).returning();
  if (!entry) return { error: "That entry no longer exists." };
  await logActivity(me, "Linked volunteer attendance", `${entry.name} (${volunteerTeam(entry.team)?.name ?? entry.team}) → registration #${reg.id} ${reg.name}`);
  revalidatePath(PAGE);
  return { ok: `Linked to ${reg.name} (#${reg.id}).` };
}

/** Removes a hand-made link, so the entry is matched automatically again. */
export async function unlinkVolunteerAttendance(id: number) {
  const me = await requireAdmin();
  const [entry] = await requireDb().update(s.volunteerAttendance).set({ submissionId: null }).where(eq(s.volunteerAttendance.id, id)).returning();
  if (entry) await logActivity(me, "Unlinked volunteer attendance", entry.name);
  revalidatePath(PAGE);
}

export async function deleteVolunteerAttendance(id: number) {
  const me = await requireAdmin();
  const [entry] = await requireDb().delete(s.volunteerAttendance).where(eq(s.volunteerAttendance.id, id)).returning();
  if (entry) await logActivity(me, "Deleted volunteer attendance", `${entry.name} <${entry.email}> (${volunteerTeam(entry.team)?.name ?? entry.team})`);
  revalidatePath(PAGE);
}
