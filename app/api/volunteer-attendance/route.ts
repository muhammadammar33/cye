import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { getSettings } from "@/lib/content";
import { db, schema as s } from "@/lib/db";
import { attendanceSchema } from "@/lib/volunteerAttendance";

const json = (body: unknown, status = 200) => Response.json(body, { status });

/** Saves one volunteer attendance form. A second entry with the same email and name for the same team updates the first. */
export async function POST(req: NextRequest) {
  if (!db) return json({ ok: false, error: "The form is temporarily unavailable. Please try again later." }, 503);
  const settings = await getSettings();
  if (!settings.registration_open.volunteer_attendance) return json({ ok: false, error: "This form is closed." }, 403);

  const raw = await req.text();
  if (raw.length > 10_000) return json({ ok: false, error: "Submission is too large." }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }
  // Hidden anti-spam field. Phone autofill can fill it for real volunteers, so the entry is still saved (an admin can
  // delete spam); dropping it silently lost real attendance.
  if (typeof body.hp === "string" && body.hp.trim()) console.warn("[volunteer-attendance] anti-spam field filled; entry kept");
  const parsed = attendanceSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." }, 422);

  const { team, name, email, phone, work } = parsed.data;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  const sameName = (a: string) => a.trim().toLowerCase().replace(/\s+/g, " ") === name.toLowerCase().replace(/\s+/g, " ");
  const existing = (
    await db
      .select({ id: s.volunteerAttendance.id, name: s.volunteerAttendance.name })
      .from(s.volunteerAttendance)
      .where(and(eq(s.volunteerAttendance.team, team), eq(s.volunteerAttendance.email, email)))
  ).find((e) => sameName(e.name));
  if (existing) {
    await db.update(s.volunteerAttendance).set({ name, phone, work, ip, updatedAt: new Date() }).where(eq(s.volunteerAttendance.id, existing.id));
  } else {
    await db.insert(s.volunteerAttendance).values({ team, name, email, phone, work, ip });
  }
  return json({ ok: true });
}
