import type { NextRequest } from "next/server";
import { getSettings } from "@/lib/content";
import { db, schema as s } from "@/lib/db";
import { attendanceSchema } from "@/lib/volunteerAttendance";

const json = (body: unknown, status = 200) => Response.json(body, { status });

/** Saves one volunteer attendance form. A second entry with the same email for the same team updates the first. */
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
  // Hidden anti-spam field: pretend it worked.
  if (typeof body.hp === "string" && body.hp.trim()) return json({ ok: true });
  const parsed = attendanceSchema.safeParse(body);
  if (!parsed.success) return json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." }, 422);

  const { team, name, email, phone, work } = parsed.data;
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  await db
    .insert(s.volunteerAttendance)
    .values({ team, name, email, phone, work, ip })
    .onConflictDoUpdate({ target: [s.volunteerAttendance.team, s.volunteerAttendance.email], set: { name, phone, work, ip, updatedAt: new Date() } });
  return json({ ok: true });
}
