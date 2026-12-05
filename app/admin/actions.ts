"use server";

import bcrypt from "bcryptjs";
import { and, asc, count, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { endSession, requireAdmin, requireGateAccess, startSession } from "@/lib/auth";
import { uploadImage } from "@/lib/blob";
import { CONTENT_TAG, getSettings } from "@/lib/content";
import { db, requireDb, schema as s } from "@/lib/db";
import { SUBMISSION_STATUSES, type SubmissionStatus, type SubmissionType } from "@/lib/db/schema";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { discountedFee, normalizeCoupon } from "@/lib/coupons";
import { CHOICE_FIELDS, choiceFor } from "@/lib/competitionOptions";
import { ENTITIES, isEntity, type FieldDef } from "@/lib/admin/entities";
import { PAYMENT_STATUSES, PRE_EVENT_LABELS, PRE_EVENT_RESULTS, STATUS_LABELS, TYPE_NAMES, type PreEventResult } from "@/lib/admin/labels";
import { applyPreEventResults, matchResults, saveResults, type CsvMatch, type CsvProblem } from "@/lib/preEvents";
import { member as memberSchema, TYPE_LABELS } from "@/lib/submissions";
import { parseFilters, whereFor } from "@/lib/admin/submissionQuery";
import { GENDERS } from "@/data/event";
import { logActivity } from "@/lib/admin/log";
import { bulkEmail, deliverEmail, deliverEmailBatch, judgeEmail, sendEmail, sendEmails } from "@/lib/email";
import { sendConfirmation } from "@/lib/confirmation";
import { focalsOf } from "@/lib/focals";
import { fillJudgeTemplate, splitEmails } from "@/lib/judgeEmail";
import { fillInvite } from "@/lib/invitation";
import { fixEmailTypo, parsePassList, parseRecipients } from "@/lib/bulkEmail";
import { VOLUNTEER_ROLES } from "@/data/event";
import { passFilterConditions, unsentPass } from "@/lib/admin/passQuery";
import { emailPasses, holdersFor, issueForSubmissions, issueManualPass, issueManualPasses, passByToken, passOrigin, revokeForSubmissions, type Pass } from "@/lib/passes";
import { isPassCategory, MANUAL_PASS_CATEGORIES, PASS_CATEGORIES, PASS_FOR_TYPE, type PassCategory } from "@/lib/passCategories";

export type ActionState = { error?: string; ok?: string } | undefined;

/** Number of payment account rows in Admin → Settings. */
const PAYMENT_SLOTS = 4;

// Compared against when the email is unknown, so failed logins take the same time either way.
const DUMMY_HASH = "$2b$12$EWGzmlVP52KFwBHFVeUbM.EagAw/tc2O.K1WXn1L8JHtvt7tBSkie";

/** Expire cached content and every prerendered public page. */
function refreshContent() {
  updateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
}

/** JSON with object keys sorted, so stored and submitted values compare equal regardless of key order. */
function stable(value: unknown): string {
  return JSON.stringify(value ?? null, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v,
  );
}

/** A readable name for a content row: its name, or a contact's label. */
function rowName(row: Record<string, unknown> | undefined) {
  return String(row?.name ?? row?.label ?? "");
}

/* ----------------------------- auth ----------------------------- */

export async function login(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!db) return { error: "The database is not configured (DATABASE_URL)." };
  if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) return { error: "AUTH_SECRET is not configured." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const [admin] = await db.select().from(s.admins).where(eq(s.admins.email, email)).limit(1);
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok) {
    await logActivity(admin ?? { id: null, name: "Unknown", email: email.slice(0, 200) }, "Failed sign-in");
    return { error: "Incorrect email or password." };
  }
  await logActivity(admin, "Signed in");
  await db.update(s.admins).set({ lastLoginAt: new Date() }).where(eq(s.admins.id, admin.id));
  await startSession(admin);
  const next = String(form.get("next") ?? "");
  if (admin.role === "gate") redirect("/admin/gate");
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logout() {
  await logActivity(await requireAdmin(), "Signed out");
  await endSession();
  redirect("/admin/login");
}

/* -------------------------- submissions -------------------------- */

export async function updateSubmission(id: number, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const status = String(form.get("status")) as SubmissionStatus;
  if (!SUBMISSION_STATUSES.includes(status)) return { error: "Invalid status." };
  const notes = String(form.get("notes") ?? "").slice(0, 10_000);
  const genderRaw = String(form.get("gender") ?? "");
  const gender = (GENDERS as readonly string[]).includes(genderRaw) ? genderRaw : null;
  const paymentRaw = form.get("payment");
  const database = requireDb();
  const [before] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!before) return { error: "This submission no longer exists." };
  const paymentStatus =
    before.type === "competition" && paymentRaw !== null
      ? ((PAYMENT_STATUSES as readonly string[]).includes(String(paymentRaw)) ? String(paymentRaw) : null)
      : before.paymentStatus;
  await database.update(s.submissions).set({ status, notes: notes || null, gender, paymentStatus }).where(eq(s.submissions.id, id));
  const changes = [
    (before.paymentStatus ?? null) !== (paymentStatus ?? null) ? `Payment: ${before.paymentStatus ?? "not checked"} to ${paymentStatus ?? "not checked"}` : "",
    (before.gender ?? null) !== gender ? `Gender: ${before.gender ?? "not set"} to ${gender ?? "not set"}` : "",
    before.status !== status ? `Status: ${STATUS_LABELS[before.status]} to ${STATUS_LABELS[status]}` : "",
    (before.notes ?? "") !== notes ? "Notes updated" : "",
  ].filter(Boolean);
  if (changes.length) await logActivity(me, "Updated submission", `#${id} ${before.name} (${TYPE_NAMES[before.type]})`, changes.join("; "));
  const passNote = before.status !== status ? await syncPasses(me, [id], status) : "";
  const restored = await confirmRestored(me, [before], status);
  revalidatePath("/admin", "layout");
  return { ok: `Saved.${passNote}${restored ? " The confirmation email was sent to the applicant." : ""}` };
}

/**
 * Archived submissions moved back to New get the applicant's confirmation email, unless they already had it
 * (data.confirmationSentAt). Returns how many were emailed.
 */
async function confirmRestored(me: { id: number; name: string; email: string }, before: (typeof s.submissions.$inferSelect)[], status: SubmissionStatus) {
  if (status !== "new") return 0;
  const due = before.filter((b) => b.status === "archived" && !(b.data as Record<string, unknown>).confirmationSentAt);
  if (!due.length) return 0;
  const origin = await passOrigin();
  let sent = 0;
  for (const b of due) if (await sendConfirmation({ ...b, status }, origin)) sent++;
  await logActivity(me, "Sent confirmation emails", `${sent} of ${due.length} restored from Archived`, due.map((b) => `#${b.id} ${b.email}`).join(", ").slice(0, 2000));
  return sent;
}

/**
 * Keeps passes in step with a status change: approving issues and emails the missing passes,
 * any other status cancels the valid ones. Returns a short note for the admin.
 */
async function syncPasses(me: { id: number; name: string; email: string }, ids: number[], status: SubmissionStatus) {
  if (status !== "approved") {
    const revoked = await revokeForSubmissions(ids);
    if (revoked) await logActivity(me, "Cancelled passes", `${revoked} pass${revoked === 1 ? "" : "es"}`, `Submissions ${ids.map((n) => `#${n}`).join(", ")} no longer approved`);
    return revoked ? ` ${revoked} pass${revoked === 1 ? "" : "es"} cancelled.` : "";
  }
  const created = await issueForSubmissions(ids, me.name);
  if (!created.length) return "";
  const origin = await passOrigin();
  await logActivity(me, "Issued passes", `${created.length} pass${created.length === 1 ? "" : "es"}`, created.map((p) => `${p.code} ${p.name}`).join(", ").slice(0, 2000));
  after(() => emailPasses(created, origin));
  return ` ${created.length} pass${created.length === 1 ? "" : "es"} issued and being emailed.`;
}

const INLINE_FIELDS = {
  gender: { column: "gender", label: "Gender", empty: "not set", allowed: GENDERS as readonly string[], competitionOnly: false },
  payment: { column: "paymentStatus", label: "Payment", empty: "not checked", allowed: PAYMENT_STATUSES as readonly string[], competitionOnly: true },
  preEvent: { column: "preEventResult", label: "Pre-event", empty: "pending", allowed: PRE_EVENT_RESULTS as readonly string[], competitionOnly: true },
} as const;
export type InlineField = keyof typeof INLINE_FIELDS;

/** Inline pickers in the submissions table (gender, payment verification); saves immediately. */
export async function setSubmissionField(id: number, field: InlineField, value: string): Promise<ActionState> {
  const me = await requireAdmin();
  const def = INLINE_FIELDS[field];
  if (!def) return { error: "Unknown field." };
  const next = def.allowed.includes(value) ? value : null;
  const database = requireDb();
  const [before] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!before) return { error: "This submission no longer exists." };
  if (def.competitionOnly && before.type !== "competition") return { error: `${def.label} only applies to competition registrations.` };
  const prev = (before[def.column] as string | null) ?? null;
  if (prev === next) return { ok: "Saved." };
  await database.update(s.submissions).set({ [def.column]: next }).where(eq(s.submissions.id, id));
  await logActivity(me, "Updated submission", `#${id} ${before.name} (${TYPE_NAMES[before.type]})`, `${def.label}: ${prev ?? def.empty} to ${next ?? def.empty}`);
  // A team marked Qualified on an approved registration now gets its Competitor passes.
  const note = field === "preEvent" && next === "qualified" && before.status === "approved" ? await syncPasses(me, [id], "approved") : "";
  revalidatePath("/admin", "layout");
  return { ok: `Saved.${note}` };
}

/**
 * Rows a bulk action applies to: the ticked rows, or with allMatching=1 every submission matching the list's
 * filter (re-run here from the filter the page sent, so nothing outside it is touched).
 */
async function bulkIds(form: FormData) {
  if (form.get("allMatching") === "1") {
    const params = new URLSearchParams(String(form.get("filters") ?? "").replace(/^\?/, ""));
    const record: Record<string, string | string[]> = {};
    for (const key of new Set(params.keys())) record[key] = params.getAll(key).length > 1 ? params.getAll(key) : (params.get(key) ?? "");
    const rows = await requireDb().select({ id: s.submissions.id }).from(s.submissions).where(whereFor(parseFilters(record)));
    return rows.map((r) => r.id);
  }
  return form.getAll("ids").map(Number).filter(Number.isInteger);
}

/** Short list of ids for the activity log. */
const idList = (ids: number[]) => (ids.length > 30 ? `${ids.slice(0, 30).map((n) => `#${n}`).join(", ")} and ${ids.length - 30} more` : ids.map((n) => `#${n}`).join(", "));

export async function bulkSetStatus(form: FormData) {
  const me = await requireAdmin();
  const status = String(form.get("bulkStatus")) as SubmissionStatus;
  const ids = await bulkIds(form);
  if (!SUBMISSION_STATUSES.includes(status) || ids.length === 0) return;
  const before = status === "new" ? await requireDb().select().from(s.submissions).where(inArray(s.submissions.id, ids)) : [];
  await requireDb().update(s.submissions).set({ status }).where(inArray(s.submissions.id, ids));
  await logActivity(
    me,
    "Bulk status change",
    `${ids.length} submission${ids.length === 1 ? "" : "s"}: ${idList(ids)}`,
    `Marked as ${STATUS_LABELS[status]}`,
  );
  await syncPasses(me, ids, status);
  await confirmRestored(me, before, status);
  revalidatePath("/admin", "layout");
}

export async function deleteSubmission(id: number) {
  const me = await requireAdmin();
  const database = requireDb();
  const [row] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  await database.delete(s.submissions).where(eq(s.submissions.id, id));
  if (row) await logActivity(me, "Deleted submission", `#${id} ${row.name} (${TYPE_NAMES[row.type]})`, `${row.email}${row.subject ? `, ${row.subject}` : ""}`);
  revalidatePath("/admin", "layout");
  redirect("/admin/submissions");
}

/* ---------------------------- content ---------------------------- */

async function readField(field: FieldDef, form: FormData, folder: string): Promise<unknown> {
  const raw = form.get(field.name);
  switch (field.kind) {
    case "checkbox":
      return raw === "on";
    case "number": {
      const n = Number(raw);
      if (raw === null || raw === "" || !Number.isFinite(n)) {
        if (field.required) throw new Error(`${field.label} is required.`);
        return 0;
      }
      return Math.trunc(n);
    }
    case "list": {
      const items = String(raw ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
      if (field.required && items.length === 0) throw new Error(`${field.label} is required.`);
      return items;
    }
    case "image": {
      if (form.get(`${field.name}_remove`) === "on") return null;
      const file = form.get(`${field.name}_file`);
      if (file instanceof File && file.size > 0) return uploadImage(file, folder);
      const value = String(raw ?? "").trim();
      // next/image only serves site files and Vercel Blob uploads (see images.remotePatterns).
      const allowed = value.startsWith("/") || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(value);
      if (value && !allowed) throw new Error(`${field.label}: upload the photo here, or use a site path such as /guests/name.webp.`);
      return value || null;
    }
    case "link": {
      const value = String(raw ?? "").trim();
      if (value && !value.startsWith("/") && !value.startsWith("https://")) throw new Error(`${field.label} must start with / or https://`);
      return value || null;
    }
    default: {
      const value = String(raw ?? "").trim();
      if (field.required && !value) throw new Error(`${field.label} is required.`);
      if (field.kind === "select" && field.options && value && !field.options.includes(value)) throw new Error(`Choose a valid ${field.label.toLowerCase()}.`);
      return value;
    }
  }
}

export async function saveEntity(entity: string, id: number | null, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  if (!isEntity(entity)) return { error: "Unknown content type." };
  const def = ENTITIES[entity];
  const values: Record<string, unknown> = {};
  try {
    for (const field of def.fields) values[field.name] = await readField(field, form, "folder" in def ? def.folder : entity);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Could not save." };
  }
  if ("teamMin" in values && Number(values.teamMin) > Number(values.teamMax)) return { error: "Min team size cannot be larger than max." };
  // Coupon codes are unique and stored in capitals; no code is stored as empty, not "".
  if ("coupon" in values) values.coupon = normalizeCoupon(String(values.coupon ?? "")) || null;
  if (values.coupon) {
    const [taken] = await requireDb().select({ id: s.ambassadors.id }).from(s.ambassadors).where(eq(s.ambassadors.coupon, String(values.coupon))).limit(1);
    if (taken && taken.id !== id) return { error: `The coupon code ${values.coupon} already belongs to another ambassador.` };
  }

  const table = def.table as typeof s.guests; // every content table has an id plus the fields above
  const database = requireDb();
  if (id) {
    const [before] = (await database.select().from(table).where(eq(table.id, id)).limit(1)) as Record<string, unknown>[];
    await database.update(table).set(values).where(eq(table.id, id));
    const changed = def.fields.filter((f) => stable(before?.[f.name]) !== stable(values[f.name])).map((f) => f.label);
    if (changed.length) await logActivity(me, `Edited ${def.singular}`, rowName(values), `Changed: ${changed.join(", ")}`);
  } else {
    await database.insert(table).values(values as typeof table.$inferInsert);
    await logActivity(me, `Added ${def.singular}`, rowName(values));
  }
  refreshContent();
  redirect(`/admin/content/${entity}?saved=1`);
}

export async function deleteEntity(entity: string, id: number) {
  const me = await requireAdmin();
  if (!isEntity(entity)) return;
  const table = ENTITIES[entity].table as typeof s.guests;
  const database = requireDb();
  const [row] = (await database.select().from(table).where(eq(table.id, id)).limit(1)) as Record<string, unknown>[];
  await database.delete(table).where(eq(table.id, id));
  if (row) await logActivity(me, `Deleted ${ENTITIES[entity].singular}`, rowName(row));
  refreshContent();
  redirect(`/admin/content/${entity}?deleted=1`);
}

export async function toggleEntityActive(entity: string, id: number, active: boolean) {
  const me = await requireAdmin();
  if (!isEntity(entity)) return;
  const table = ENTITIES[entity].table as typeof s.guests;
  const [row] = (await requireDb().update(table).set({ active }).where(eq(table.id, id)).returning()) as Record<string, unknown>[];
  if (row) await logActivity(me, `${active ? "Showed" : "Hid"} ${ENTITIES[entity].singular}`, rowName(row), active ? "Now visible on the website" : "Hidden from the website");
  refreshContent();
}

/* ---------------------------- settings ---------------------------- */

export async function saveSettings(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const database = requireDb();
  const registration_open = Object.fromEntries(Object.keys(DEFAULT_SETTINGS.registration_open).map((k) => [k, form.get(`registration_open.${k}`) === "on"]));
  const inboxes: Record<string, string> = {};
  for (const k of Object.keys(DEFAULT_SETTINGS.inboxes)) {
    const v = String(form.get(`inboxes.${k}`) ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { error: `Enter a valid email for the ${k} inbox.` };
    inboxes[k] = v;
  }
  const social_links: Record<string, string> = {};
  for (const k of Object.keys(DEFAULT_SETTINGS.social_links)) {
    const v = String(form.get(`social_links.${k}`) ?? "").trim();
    if (v && !v.startsWith("https://")) return { error: `The ${k} link must start with https://` };
    social_links[k] = v;
  }
  const accounts = [];
  for (let i = 0; i < PAYMENT_SLOTS; i++) {
    const method = String(form.get(`payment.accounts.${i}.method`) ?? "").trim();
    const title = String(form.get(`payment.accounts.${i}.title`) ?? "").trim();
    const number = String(form.get(`payment.accounts.${i}.number`) ?? "").trim();
    if (!method && !title && !number) continue;
    if (!method || !number) return { error: `Payment account ${i + 1}: enter at least the method and the account number.` };
    accounts.push({ method: method.slice(0, 80), title: title.slice(0, 120), number: number.slice(0, 80) });
  }
  const payment = {
    slipRequired: form.get("payment.slipRequired") === "on",
    instructions: String(form.get("payment.instructions") ?? "").trim().slice(0, 2000),
    accounts,
  };
  const next = { registration_open, inboxes, social_links, payment };
  const current = new Map((await database.select().from(s.settings)).map((row) => [row.key, row.value]));
  const changed: string[] = [];
  for (const [key, value] of Object.entries(next)) {
    if (stable(current.get(key)) !== stable(value)) changed.push(SETTING_LABELS[key] ?? key);
    await database.insert(s.settings).values({ key, value }).onConflictDoUpdate({ target: s.settings.key, set: { value } });
  }
  if (changed.length) await logActivity(me, "Updated settings", changed.join(", "), describeRegistrationChanges(current.get("registration_open"), registration_open));
  refreshContent();
  return { ok: "Settings saved. The website updates within a few seconds." };
}

const SETTING_LABELS: Record<string, string> = {
  registration_open: "Registrations",
  inboxes: "Notification inboxes",
  social_links: "Social links",
  payment: "Competition payments",
};

/** e.g. "Opened: visitor. Closed: ambassador" so the log shows which forms were switched. */
function describeRegistrationChanges(before: unknown, after: Record<string, boolean>) {
  const prev = (before ?? DEFAULT_SETTINGS.registration_open) as Record<string, boolean>;
  const opened = Object.keys(after).filter((k) => after[k] && !prev[k]);
  const closed = Object.keys(after).filter((k) => !after[k] && prev[k]);
  return [opened.length ? `Opened: ${opened.join(", ")}` : "", closed.length ? `Closed: ${closed.join(", ")}` : ""].filter(Boolean).join(". ") || null;
}

/* ----------------------------- admins ----------------------------- */

export async function createAdmin(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const role = form.get("role") === "gate" ? "gate" : "admin";
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a name and a valid email." };
  if (password.length < 10) return { error: "Password must be at least 10 characters." };
  const database = requireDb();
  const [existing] = await database.select({ id: s.admins.id }).from(s.admins).where(eq(s.admins.email, email)).limit(1);
  if (existing) return { error: "An admin with that email already exists." };
  await database.insert(s.admins).values({ name, email, role, passwordHash: await bcrypt.hash(password, 12) });
  await logActivity(me, role === "gate" ? "Added gate staff" : "Added admin", `${name} (${email})`);
  revalidatePath("/admin/admins");
  return { ok: `Added ${email}.` };
}

export async function deleteAdmin(id: number) {
  const me = await requireAdmin();
  if (me.id === id) return;
  const database = requireDb();
  const [{ n }] = await database.select({ n: count() }).from(s.admins);
  if (n <= 1) return;
  const [removed] = await database.delete(s.admins).where(eq(s.admins.id, id)).returning();
  if (removed) await logActivity(me, "Removed admin", `${removed.name} (${removed.email})`);
  revalidatePath("/admin/admins");
}

export async function changePassword(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 10) return { error: "New password must be at least 10 characters." };
  const database = requireDb();
  const [admin] = await database.select().from(s.admins).where(eq(s.admins.id, me.id)).limit(1);
  if (!admin || !(await bcrypt.compare(current, admin.passwordHash))) return { error: "Current password is incorrect." };
  await database.update(s.admins).set({ passwordHash: await bcrypt.hash(next, 12) }).where(eq(s.admins.id, me.id));
  await logActivity(me, "Changed own password");
  return { ok: "Password updated." };
}

/* ----------------------------- passes ----------------------------- */

/** A pass for someone without a form submission: focal persons and the event team. */
export async function createManualPass(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const category = String(form.get("category")) as PassCategory;
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const detail = String(form.get("detail") ?? "").trim().slice(0, 200) || null;
  const institution = String(form.get("institution") ?? "").trim().slice(0, 200) || null;
  if (!(MANUAL_PASS_CATEGORIES as readonly string[]).includes(category)) return { error: "Choose Focal Person or Event Team." };
  if (!name) return { error: "Name is required." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  const pass = await issueManualPass({ category, name, email, detail, institution }, me.name);
  const sent = await emailPasses([pass], await passOrigin());
  await logActivity(me, "Issued pass", `${pass.code} ${name} (${PASS_CATEGORIES[category].label})`, sent ? `Emailed to ${email}` : `Not emailed (${email})`);
  revalidatePath("/admin/passes");
  return sent ? { ok: `Pass ${pass.code} emailed to ${email}.` } : { error: `Pass ${pass.code} created, but the email could not be sent. Use Resend from the list.` };
}

/**
 * Issues passes to a pasted list of candidates (manually qualified / offline people). Each line is a bare
 * email, or "Name, email". Email-only lines borrow the name from a matching website registration. Passes
 * for emails that already hold a valid pass in this category are skipped; the emails queue to the outbox.
 */
export async function sendPassesToList(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const category = String(form.get("category") ?? "");
  if (!isPassCategory(category)) return { error: "Choose a pass type." };
  const detail = String(form.get("detail") ?? "").trim().slice(0, 200) || null;
  const parsed = parsePassList(String(form.get("list") ?? ""));
  if (!parsed.entries.length) return { error: "No valid email addresses in the list." };
  if (parsed.entries.length > 2000) return { error: "That is more than 2,000 in one go; split it up." };

  const db = requireDb();
  const emails = parsed.entries.map((e) => e.email); // already lowercased + typo-fixed by the parser

  // Names/institutions for email-only lines, from a matching website registration (emails are stored lowercased).
  const subs = await db
    .select({ email: s.submissions.email, name: s.submissions.name, institution: s.submissions.institution })
    .from(s.submissions)
    .where(inArray(s.submissions.email, emails));
  const known = new Map<string, { name: string; institution: string | null }>();
  for (const r of subs) if (!known.has(r.email)) known.set(r.email, { name: r.name, institution: r.institution ?? null });

  // Emails that already hold a valid pass in this category — skip to avoid duplicates.
  const existing = await db
    .select({ email: s.passes.email })
    .from(s.passes)
    .where(and(eq(s.passes.category, category), isNull(s.passes.revokedAt), inArray(sql`lower(${s.passes.email})`, emails)));
  const alreadyHas = new Set(existing.map((r) => r.email.toLowerCase()));

  const toIssue: { category: PassCategory; name: string; email: string; detail: string | null; institution: string | null }[] = [];
  const needName: string[] = [];
  let skipped = 0;
  for (const e of parsed.entries) {
    if (alreadyHas.has(e.email)) {
      skipped++;
      continue;
    }
    const name = e.name ?? known.get(e.email)?.name ?? null;
    if (!name) {
      needName.push(e.email);
      continue;
    }
    toIssue.push({ category, name, email: e.email, detail, institution: known.get(e.email)?.institution ?? null });
  }

  const label = PASS_CATEGORIES[category].label;
  const notes: string[] = [];
  if (skipped) notes.push(`${skipped} already had a ${label} pass`);
  if (needName.length) notes.push(`${needName.length} skipped — no name (write them as "Name, email"): ${needName.slice(0, 5).join(", ")}${needName.length > 5 ? "…" : ""}`);
  if (parsed.invalid.length) notes.push(`${parsed.invalid.length} invalid line${parsed.invalid.length === 1 ? "" : "s"}`);
  if (!toIssue.length) return { error: `Nothing to issue${notes.length ? `. ${notes.join("; ")}` : ""}.` };

  const passes = await issueManualPasses(toIssue, me.name);
  await emailPasses(passes, await passOrigin()); // queues the pass emails to the outbox
  await logActivity(me, "Issued passes from list", `${passes.length} × ${label}`, `Queued to outbox${notes.length ? `; ${notes.join("; ")}` : ""}`);
  revalidatePath("/admin/outbox");
  revalidatePath("/admin/passes");
  revalidatePath("/admin", "layout");
  return { ok: `Issued ${passes.length} ${label} pass${passes.length === 1 ? "" : "es"} and sent the emails.${notes.length ? ` (${notes.join("; ")})` : ""}` };
}

/** Sends (or resends) a pass email now. The button reads the pass id from the form; returns sent/failed for its spinner. */
/**
 * If a holder's details were edited on their registration since the pass was issued, updates the pass first so
 * the email goes to the current address (not the one it was issued with). Returns the passes as they now stand.
 */
async function refreshHolders(passes: Pass[]): Promise<Pass[]> {
  const subIds = [...new Set(passes.map((p) => p.submissionId).filter((id): id is number => id != null))];
  if (!subIds.length) return passes;
  const db = requireDb();
  const subs = await db.select({ id: s.submissions.id, data: s.submissions.data }).from(s.submissions).where(inArray(s.submissions.id, subIds));
  const membersOf = new Map(subs.map((sub) => [sub.id, Array.isArray((sub.data as Record<string, unknown>)?.members) ? ((sub.data as Record<string, unknown>).members as Member[]) : []]));
  const out: Pass[] = [];
  for (const pass of passes) {
    const members = pass.submissionId ? (membersOf.get(pass.submissionId) ?? []) : [];
    const m = members.find((x) => (x.name ?? "") === pass.name) ?? (members.length === 1 ? members[0] : undefined);
    if (m && m.email && (m.email.toLowerCase() !== pass.email.toLowerCase() || m.name !== pass.name || (m.institution ?? null) !== pass.institution)) {
      const [updated] = await db.update(s.passes).set({ name: m.name, email: m.email, institution: m.institution ?? null }).where(eq(s.passes.id, pass.id)).returning();
      out.push(updated ?? pass);
    } else out.push(pass);
  }
  return out;
}

export async function resendPass(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return { error: "Invalid pass." };
  const db = requireDb();
  const [pass] = await db.select().from(s.passes).where(eq(s.passes.id, id)).limit(1);
  if (!pass || pass.revokedAt) return { error: "This pass is cancelled or no longer exists." };
  const [current] = await refreshHolders([pass]);
  const sent = await emailPasses([current], await passOrigin());
  await logActivity(me, "Sent pass", `${current.code} ${current.name}`, sent ? `Emailed to ${current.email}` : "Send failed");
  revalidatePath("/admin", "layout");
  return sent ? { ok: `Pass sent to ${current.email}.` } : { error: "The email could not be sent — see Sent emails for the reason." };
}

/** Most passes one click of "Email all unsent" sends; the button can be clicked again for the rest. */
const BULK_PASS_LIMIT = 500;

/** Emails every valid, never-emailed pass that matches the Passes page's current pass-type and search filters. */
export async function sendUnsentPasses(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const rawCategory = String(form.get("category") ?? "");
  const category = isPassCategory(rawCategory) ? rawCategory : "";
  const q = String(form.get("q") ?? "").trim().slice(0, 100);
  const db = requireDb();
  const where = and(unsentPass, ...passFilterConditions({ category, q }));
  const [pending, [{ total }]] = await Promise.all([
    db.select().from(s.passes).where(where).orderBy(asc(s.passes.createdAt), asc(s.passes.id)).limit(BULK_PASS_LIMIT),
    db.select({ total: count() }).from(s.passes).where(where),
  ]);
  if (!pending.length) return { ok: "There are no unsent passes to email." };

  const passes = await refreshHolders(pending);
  const sent = await emailPasses(passes, await passOrigin());
  const failed = passes.length - sent;
  const scope = [category ? PASS_CATEGORIES[category].label : "", q ? `matching "${q}"` : ""].filter(Boolean).join(" ");
  await logActivity(me, "Sent passes", `${sent} unsent pass${sent === 1 ? "" : "es"}${scope ? ` (${scope})` : ""}`, passes.map((p) => `${p.code} ${p.name}`).join(", ").slice(0, 2000));
  revalidatePath("/admin", "layout");

  if (!sent) return { error: "The passes could not be sent — see Sent emails for the reason." };
  const done = `Emailed ${sent} pass${sent === 1 ? "" : "es"}.`;
  if (failed) return { error: `${done} ${failed} could not be sent — see Sent emails for the reason.` };
  const left = total - sent;
  return { ok: left > 0 ? `${done} ${left} more still to send — click again.` : done };
}

export async function revokePass(id: number) {
  const me = await requireAdmin();
  const [pass] = await requireDb().update(s.passes).set({ revokedAt: new Date() }).where(and(eq(s.passes.id, id), isNull(s.passes.revokedAt))).returning();
  if (pass) await logActivity(me, "Cancelled pass", `${pass.code} ${pass.name}`);
  revalidatePath("/admin", "layout");
}

/** Issues and emails passes for approved submissions that don't have one yet (e.g. approved before passes existed). */
export async function sendMissingPasses() {
  const me = await requireAdmin();
  const types = Object.keys(PASS_FOR_TYPE) as (keyof typeof PASS_FOR_TYPE)[];
  const approved = await requireDb()
    .select({ id: s.submissions.id })
    .from(s.submissions)
    .where(and(eq(s.submissions.status, "approved"), inArray(s.submissions.type, types)));
  const created = await issueForSubmissions(approved.map((r) => r.id), me.name);
  if (created.length) {
    const origin = await passOrigin();
    await logActivity(me, "Issued passes", `${created.length} missing pass${created.length === 1 ? "" : "es"}`, created.map((p) => `${p.code} ${p.name}`).join(", ").slice(0, 2000));
    after(() => emailPasses(created, origin));
  }
  revalidatePath("/admin", "layout");
}

/** Gate check-in from the pass page (admins only). */
export async function checkInPass(token: string) {
  const me = await requireGateAccess();
  const pass = await passByToken(token);
  if (!pass || pass.revokedAt || pass.checkedInAt) return;
  await requireDb().update(s.passes).set({ checkedInAt: new Date() }).where(eq(s.passes.id, pass.id));
  await logActivity(me, "Checked in", `${pass.code} ${pass.name}`);
  revalidatePath(`/pass/${token}`);
}

/* ---------------------------- pre-events ---------------------------- */

const preEventValue = (raw: unknown) => ((PRE_EVENT_RESULTS as readonly string[]).includes(String(raw)) ? (String(raw) as PreEventResult) : null);

/** Marks the pre-event result of the selected registrations (Submissions table, bulk). */
export async function bulkSetPreEvent(form: FormData) {
  const me = await requireAdmin();
  const result = preEventValue(form.get("bulkPreEvent"));
  const ids = await bulkIds(form);
  if (!ids.length) return;
  await requireDb()
    .update(s.submissions)
    .set({ preEventResult: result })
    .where(and(inArray(s.submissions.id, ids), eq(s.submissions.type, "competition")));
  await logActivity(me, "Pre-event results", `${ids.length} registration${ids.length === 1 ? "" : "s"}: ${idList(ids)}`, `Marked ${PRE_EVENT_LABELS[result ?? ""]}`);
  if (result === "qualified") await syncPasses(me, ids, "approved");
  revalidatePath("/admin", "layout");
}

/**
 * Marks the teams of a pre-event competition whose team-lead or member email is in the pasted list as
 * Qualified, and issues the Competitor passes for the approved ones (queued to the outbox). The quick
 * "paste the qualifiers" flow — the tracker and passes both update.
 */
export async function qualifyByEmails(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const competition = String(form.get("competition") ?? "").trim();
  const db = requireDb();
  const [comp] = await db.select({ name: s.competitions.name }).from(s.competitions).where(and(eq(s.competitions.name, competition), eq(s.competitions.preEvent, true))).limit(1);
  if (!comp) return { error: "Choose a pre-event competition." };
  const parsed = parseRecipients(String(form.get("emails") ?? ""));
  if (!parsed.valid.length) return { error: "Paste at least one valid email (team lead or member)." };
  const want = new Set(parsed.valid);

  const subs = await db
    .select()
    .from(s.submissions)
    .where(and(eq(s.submissions.type, "competition"), eq(s.submissions.subject, competition), notInArray(s.submissions.status, ["rejected", "archived"])));
  const emailsOf = (sub: (typeof subs)[number]) => {
    const data = sub.data as Record<string, unknown>;
    const members = Array.isArray(data?.members) ? (data.members as Record<string, unknown>[]) : [];
    return [sub.email.toLowerCase(), ...members.map((m) => (typeof m.email === "string" ? m.email.toLowerCase() : "")).filter(Boolean)];
  };
  const matched = subs.filter((sub) => emailsOf(sub).some((e) => want.has(e)));
  if (!matched.length) return { error: `No ${competition} team matched those emails.` };

  const ids = matched.map((m) => m.id);
  await db.update(s.submissions).set({ preEventResult: "qualified" }).where(inArray(s.submissions.id, ids));
  const approvedIds = matched.filter((m) => m.status === "approved").map((m) => m.id);
  const note = approvedIds.length ? await syncPasses(me, approvedIds, "approved") : "";
  await logActivity(me, "Qualified by email list", `${competition}: ${ids.length} team${ids.length === 1 ? "" : "s"}`, `${approvedIds.length} approved · ${parsed.valid.length} email${parsed.valid.length === 1 ? "" : "s"} pasted`);
  revalidatePath("/admin", "layout");

  const matchedEmails = new Set(matched.flatMap(emailsOf));
  const notFound = parsed.valid.filter((e) => !matchedEmails.has(e));
  const unapproved = ids.length - approvedIds.length;
  return {
    ok:
      `Marked ${ids.length} ${competition} team${ids.length === 1 ? "" : "s"} Qualified.${note}` +
      (notFound.length ? ` ${notFound.length} email${notFound.length === 1 ? "" : "s"} matched no ${competition} team.` : "") +
      (unapproved ? ` ${unapproved} team${unapproved === 1 ? "" : "s"} not yet approved — their passes issue on approval.` : ""),
  };
}

/** Sets every still-Pending team of a pre-event competition to Not qualified (run when results are final). */
export async function disqualifyPending(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const competition = String(form.get("competition") ?? "").trim();
  const db = requireDb();
  const [comp] = await db.select({ name: s.competitions.name }).from(s.competitions).where(and(eq(s.competitions.name, competition), eq(s.competitions.preEvent, true))).limit(1);
  if (!comp) return { error: "Choose a pre-event competition." };
  const rows = await db
    .update(s.submissions)
    .set({ preEventResult: "not_qualified" })
    .where(and(eq(s.submissions.type, "competition"), eq(s.submissions.subject, competition), isNull(s.submissions.preEventResult)))
    .returning({ id: s.submissions.id });
  await logActivity(me, "Disqualified remaining pending", competition, `${rows.length} team${rows.length === 1 ? "" : "s"} → Not qualified`);
  revalidatePath("/admin", "layout");
  return { ok: `Marked ${rows.length} remaining ${competition} team${rows.length === 1 ? "" : "s"} Not qualified.` };
}

/** Pre-event panel on a registration: team result and which members were absent. */
export async function savePreEvent(id: number, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const result = preEventValue(form.get("result"));
  const absent = [...new Set(form.getAll("absent").map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
  const database = requireDb();
  const [before] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!before || before.type !== "competition") return { error: "Not a competition registration." };
  await database.update(s.submissions).set({ preEventResult: result, preEventAbsent: absent.length ? absent : null }).where(eq(s.submissions.id, id));
  await logActivity(me, "Pre-event result", `#${id} ${before.name} (${before.subject})`, `${PRE_EVENT_LABELS[result ?? ""]}${absent.length ? `; absent: ${absent.join(", ")}` : ""}`);
  const note = result === "qualified" && before.status === "approved" ? await syncPasses(me, [id], "approved") : "";
  revalidatePath("/admin", "layout");
  return { ok: `Saved.${note}` };
}

export type ResultsListState = { error?: string; ok?: string; matches?: CsvMatch[]; problems?: CsvProblem[]; saved?: boolean } | undefined;

/** Results list from a campus (CSV or pasted WhatsApp lines): preview first, then save. */
export async function importPreEventResults(_prev: ResultsListState, form: FormData): Promise<ResultsListState> {
  const me = await requireAdmin();
  const file = form.get("file");
  const pasted = String(form.get("text") ?? "");
  const text = file instanceof File && file.size > 0 ? (file.size > 2_000_000 ? "" : await file.text()) : pasted;
  if (!text.trim()) return { error: "Upload a CSV file or paste the results first." };
  const { matches, problems } = await matchResults(text.slice(0, 500_000));
  if (form.get("mode") !== "save") return { matches, problems };
  const changed = await saveResults(matches);
  await logActivity(me, "Pre-event results imported", `${matches.length} line${matches.length === 1 ? "" : "s"}, ${changed.length} registration${changed.length === 1 ? "" : "s"}`, problems.length ? `${problems.length} line(s) not matched` : null);
  const approvedQualified = await requireDb()
    .select({ id: s.submissions.id })
    .from(s.submissions)
    .where(and(inArray(s.submissions.id, changed.length ? changed : [-1]), eq(s.submissions.status, "approved"), eq(s.submissions.preEventResult, "qualified")));
  const note = approvedQualified.length ? await syncPasses(me, approvedQualified.map((r) => r.id), "approved") : "";
  revalidatePath("/admin", "layout");
  return { ok: `Saved results for ${changed.length} registration${changed.length === 1 ? "" : "s"}.${note}`, problems, saved: true };
}

/** Moves everyone marked Not qualified or Absent to visitors and emails them (with an apology where needed). */
export async function sendPreEventResults() {
  const me = await requireAdmin();
  const r = await applyPreEventResults(me.name);
  if (r.moved) {
    await logActivity(
      me,
      "Sent pre-event results",
      `${r.moved} people moved to visitors`,
      `${r.cancelled} Competitor passes cancelled; ${r.emailed} emails sent (${r.apologies} with apology)`,
    );
  }
  revalidatePath("/admin", "layout");
}

/* --------------------------- team members --------------------------- */

type Member = { name: string; email: string; phone?: string; institution?: string; gender?: string };

/** Team size limits of the competition a registration is for. */
async function teamLimits(subject: string | null) {
  const [c] = await requireDb()
    .select({ teamMin: s.competitions.teamMin, teamMax: s.competitions.teamMax })
    .from(s.competitions)
    .where(eq(s.competitions.name, subject ?? ""))
    .limit(1);
  return c ?? null;
}

/**
 * Adds a member to a registered team (the fee is per team, so nothing else changes). Same checks as the
 * registration form; stays within the competition's team limit. An approved team's new member gets their pass.
 */
export async function addTeamMember(id: number, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const database = requireDb();
  const [sub] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!sub || sub.type !== "competition") return { error: "Not a competition registration." };
  const parsed = memberSchema.safeParse(Object.fromEntries(["name", "email", "phone", "institution", "gender"].map((k) => [k, String(form.get(k) ?? "")])));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: `${issue.path.join(".") || "Member"}: ${issue.message}` };
  }
  const members = Array.isArray(sub.data.members) ? (sub.data.members as Member[]) : [];
  const limits = await teamLimits(sub.subject);
  if (limits && members.length >= limits.teamMax) return { error: `${sub.subject} allows at most ${limits.teamMax} members; this team is full.` };
  if (members.some((m) => m.email?.toLowerCase() === parsed.data.email)) return { error: "That email is already on this team." };
  const next = [...members, parsed.data];
  await database.update(s.submissions).set({ data: { ...sub.data, members: next, size: next.length } }).where(eq(s.submissions.id, id));
  await logActivity(me, "Added team member", `#${id} ${sub.subject}, team ${String(sub.data.team || sub.name)}`, `${parsed.data.name} (${parsed.data.email})`);
  const note = sub.status === "approved" ? await syncPasses(me, [id], "approved") : "";
  revalidatePath("/admin", "layout");
  return { ok: `Added ${parsed.data.name}.${note || (sub.status === "approved" ? "" : " Their pass is sent when the team is approved.")}` };
}

/**
 * Edits a member's details (same checks as the registration form). Editing the lead also updates the
 * registration's contact details. The member's pass keeps its link and takes the new details; if the email
 * changed, the pass is emailed to the new address.
 */
export async function editTeamMember(id: number, index: number, originalEmail: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const database = requireDb();
  const [sub] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!sub || sub.type !== "competition") return { error: "Not a competition registration." };
  const members = Array.isArray(sub.data.members) ? (sub.data.members as Member[]) : [];
  const old = members[index];
  if (!old || (old.email ?? "").toLowerCase() !== originalEmail.toLowerCase()) return { error: "The team changed meanwhile. Reload the page and try again." };
  const parsed = memberSchema.safeParse(Object.fromEntries(["name", "email", "phone", "institution", "gender"].map((k) => [k, String(form.get(k) ?? "")])));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: `${issue.path.join(".") || "Member"}: ${issue.message}` };
  }
  const next = parsed.data;
  if (members.some((m, i) => i !== index && m.email?.toLowerCase() === next.email.toLowerCase())) return { error: "That email is already on this team." };
  const changed = (["name", "email", "phone", "institution", "gender"] as const).filter((k) => String(old[k] ?? "") !== String(next[k] ?? ""));
  if (!changed.length) return { error: "Nothing changed." };

  const list = members.map((m, i) => (i === index ? { ...m, ...next } : m));
  const update: Partial<typeof s.submissions.$inferInsert> = { data: { ...sub.data, members: list } };
  // The lead's details are also the registration's contact details.
  if (index === 0) Object.assign(update, { name: next.name, email: next.email, phone: next.phone, institution: next.institution, gender: next.gender });
  const oldEmail = (old.email ?? "").toLowerCase();
  if (oldEmail !== next.email.toLowerCase() && sub.preEventAbsent?.includes(oldEmail)) {
    update.preEventAbsent = sub.preEventAbsent.map((e) => (e === oldEmail ? next.email.toLowerCase() : e));
  }
  await database.update(s.submissions).set(update).where(eq(s.submissions.id, id));

  // The member's valid pass keeps its QR link and takes the new details. It can be a Competitor pass or the
  // Visitor pass they were moved to, and an earlier edit may have left its email stale — so match on the old
  // identity first, then fall back to the member's name, the old email, or (for a solo team) the only pass.
  const valid = await database.select().from(s.passes).where(and(eq(s.passes.submissionId, id), isNull(s.passes.revokedAt)));
  const oldName = old.name ?? "";
  const target =
    valid.find((p) => p.email.toLowerCase() === oldEmail && p.name === oldName) ??
    valid.find((p) => p.name === oldName) ??
    valid.find((p) => p.email.toLowerCase() === oldEmail) ??
    (valid.length === 1 ? valid[0] : undefined);
  let note = "";
  if (target) {
    const [pass] = await database
      .update(s.passes)
      .set({ name: next.name, email: next.email, institution: next.institution })
      .where(eq(s.passes.id, target.id))
      .returning();
    if (pass && target.email.toLowerCase() !== next.email.toLowerCase()) {
      const sent = await emailPasses([pass], await passOrigin());
      note = sent ? ` Pass ${pass.code} emailed to ${next.email}.` : ` Pass ${pass.code} updated, but emailing ${next.email} failed; use Resend.`;
    } else if (pass) {
      note = ` Pass ${pass.code} updated.`;
    }
  }
  await logActivity(
    me,
    "Edited team member",
    `#${id} ${sub.subject}, team ${String(sub.data.team || sub.name)}`,
    changed.map((k) => `${k}: ${String(old[k] ?? "") || "(empty)"} → ${String(next[k] ?? "")}`).join("; "),
  );
  revalidatePath("/admin", "layout");
  return { ok: `Saved ${next.name}.${note}` };
}

/**
 * Makes a member the team lead: they move to the top of the team and their details become the registration's
 * contact details; the old lead stays on as a member. Passes and their links are unchanged and nothing is emailed.
 */
export async function makeTeamLead(id: number, index: number, email: string) {
  const me = await requireAdmin();
  const database = requireDb();
  const [sub] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!sub || sub.type !== "competition" || index < 1) return;
  const members = Array.isArray(sub.data.members) ? (sub.data.members as Member[]) : [];
  const lead = members[index];
  if (!lead || (lead.email ?? "").toLowerCase() !== email.toLowerCase()) return; // list changed meanwhile
  const list = [lead, ...members.filter((_, i) => i !== index)];
  await database
    .update(s.submissions)
    .set({
      data: { ...sub.data, members: list },
      name: lead.name,
      email: lead.email,
      phone: lead.phone ?? sub.phone,
      institution: lead.institution ?? sub.institution,
      gender: lead.gender ?? sub.gender,
    })
    .where(eq(s.submissions.id, id));
  await logActivity(me, "Changed team lead", `#${id} ${sub.subject}, team ${String(sub.data.team || sub.name)}`, `${members[0]?.name ?? sub.name} → ${lead.name} (${lead.email})`);
  revalidatePath("/admin", "layout");
}

/** Removes a member (not the team lead) and cancels their pass. */
export async function removeTeamMember(id: number, index: number, email: string) {
  const me = await requireAdmin();
  const database = requireDb();
  const [sub] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!sub || sub.type !== "competition" || index < 1) return;
  const members = Array.isArray(sub.data.members) ? (sub.data.members as Member[]) : [];
  const gone = members[index];
  if (!gone || gone.email?.toLowerCase() !== email.toLowerCase()) return; // list changed meanwhile
  const limits = await teamLimits(sub.subject);
  if (limits && members.length - 1 < limits.teamMin) return;
  const next = members.filter((_, i) => i !== index);
  const absent = (sub.preEventAbsent ?? []).filter((e) => e !== email.toLowerCase());
  await database
    .update(s.submissions)
    .set({ data: { ...sub.data, members: next, size: next.length }, preEventAbsent: absent.length ? absent : null })
    .where(eq(s.submissions.id, id));
  const cancelled = await database
    .update(s.passes)
    .set({ revokedAt: new Date() })
    .where(and(eq(s.passes.submissionId, id), eq(s.passes.email, gone.email), eq(s.passes.name, gone.name), isNull(s.passes.revokedAt)))
    .returning({ code: s.passes.code });
  await logActivity(
    me,
    "Removed team member",
    `#${id} ${sub.subject}, team ${String(sub.data.team || sub.name)}`,
    `${gone.name} (${gone.email})${cancelled.length ? `; cancelled ${cancelled.map((c) => c.code).join(", ")}` : ""}`,
  );
  revalidatePath("/admin", "layout");
}

/* ------------------------ change competition ------------------------ */

/** Relabels a team's valid Competitor passes after its details change; the QR links stay the same. Returns them. */
async function relabelPasses(sub: typeof s.submissions.$inferSelect) {
  const database = requireDb();
  const details = new Map(holdersFor(sub).map((h) => [`${h.email.toLowerCase()}|${h.name.toLowerCase()}`, h.detail]));
  const passes = await database
    .select({ id: s.passes.id, name: s.passes.name, email: s.passes.email })
    .from(s.passes)
    .where(and(eq(s.passes.submissionId, sub.id), eq(s.passes.category, "competition"), isNull(s.passes.revokedAt)));
  for (const p of passes) {
    const detail = details.get(`${p.email.toLowerCase()}|${p.name.toLowerCase()}`);
    if (detail !== undefined) await database.update(s.passes).set({ detail }).where(eq(s.passes.id, p.id));
  }
  return passes;
}

/** Renames a competition team. Its passes keep their links and are relabelled with the new name; nothing is emailed. */
export async function renameTeam(id: number, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const database = requireDb();
  const [sub] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!sub || sub.type !== "competition") return { error: "Not a competition registration." };
  const name = String(form.get("team") ?? "").replace(/\s+/g, " ").trim();
  const before = typeof sub.data.team === "string" ? sub.data.team : "";
  const members = Array.isArray(sub.data.members) ? sub.data.members.length : 0;
  if (!name && members > 1) return { error: "A team of more than one needs a team name." };
  if (name.length > 120) return { error: "Keep the team name under 120 characters." };
  if (name === before) return { error: "That is already the team name." };

  const data: Record<string, unknown> = { ...sub.data, team: name };
  if (!name) delete data.team;
  await database.update(s.submissions).set({ data }).where(eq(s.submissions.id, id));
  const passes = await relabelPasses({ ...sub, data });
  await logActivity(me, "Renamed team", `#${id} ${sub.subject}`, `${before || "(no name)"} → ${name || "(no name)"}`);
  revalidatePath("/admin", "layout");
  return { ok: `Team renamed to ${name || "(no name)"}.${passes.length ? ` ${passes.length} pass${passes.length === 1 ? "" : "es"} updated.` : ""}` };
}

/**
 * Moves a registration to another competition (e.g. a team that applied to the wrong one). The team must fit
 * the new competition's size limits, and a competition with a required choice (Speech language, Arts category)
 * needs it picked. The fee becomes the new competition's, keeping any coupon discount. The pre-event result is
 * cleared, as it belonged to the old competition. Approved teams keep their passes (same links, nothing
 * emailed), relabelled with the new competition; members without a pass yet get one.
 */
export async function changeCompetition(id: number, _prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const database = requireDb();
  const [sub] = await database.select().from(s.submissions).where(eq(s.submissions.id, id)).limit(1);
  if (!sub || sub.type !== "competition") return { error: "Not a competition registration." };
  const target = String(form.get("competition") ?? "");
  if (!target || target === sub.subject) return { error: "Choose a different competition." };
  const [comp] = await database.select().from(s.competitions).where(eq(s.competitions.name, target)).limit(1);
  if (!comp) return { error: "That competition no longer exists." };

  const members = Array.isArray(sub.data.members) ? (sub.data.members as Member[]) : [];
  const size = members.length || Number(sub.data.size) || 1;
  if (size < comp.teamMin || size > comp.teamMax) {
    const allowed = comp.teamMin === comp.teamMax ? `${comp.teamMin}` : `${comp.teamMin} to ${comp.teamMax}`;
    return { error: `${comp.name} allows ${allowed} member${comp.teamMax === 1 ? "" : "s"}; this team has ${size}. Add or remove members first.` };
  }
  const data: Record<string, unknown> = { ...sub.data };
  const choice = choiceFor(comp.name);
  for (const field of CHOICE_FIELDS) if (field !== choice?.field) delete data[field];
  if (choice) {
    const picked = String(form.get("choice") ?? "");
    if (!choice.options.includes(picked)) return { error: `${comp.name}: ${choice.prompt}.` };
    data[choice.field] = picked;
  }

  // The new fee, with the coupon (if any) applied again.
  const before = String(sub.data.fee ?? "");
  if (data.coupon) {
    const after = discountedFee(comp.fee);
    data.feeBeforeCoupon = comp.fee;
    data.fee = after ?? comp.fee;
  } else {
    data.fee = comp.fee;
  }
  data.competition = comp.name;

  const moved = { ...sub, subject: comp.name, data };
  await database
    .update(s.submissions)
    .set({ subject: comp.name, data, preEventResult: null, preEventAbsent: null })
    .where(eq(s.submissions.id, id));

  const passes = await relabelPasses(moved);

  const feeNote = before === String(data.fee) ? `fee unchanged (${String(data.fee)})` : `fee ${before || "not set"} → ${String(data.fee)}`;
  await logActivity(me, "Changed competition", `#${id} team ${String(sub.data.team || sub.name)}`, `${sub.subject} → ${comp.name}; ${feeNote}`);
  const note = sub.status === "approved" ? await syncPasses(me, [id], "approved") : "";
  revalidatePath("/admin", "layout");
  return {
    ok: `Moved to ${comp.name}; ${feeNote}.${passes.length ? ` ${passes.length} pass${passes.length === 1 ? "" : "es"} updated.` : ""}${note}`,
  };
}

/* --------------------------- judge emails --------------------------- */

const emailAddress = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Emails a judge an invitation for a competition. The subject and message come from the template on the page
 * (editable); placeholders are filled here with the judge's name and the competition's focal person(s).
 */
export async function sendJudgeEmail(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const name = String(form.get("competition") ?? "");
  const judge = String(form.get("judge") ?? "").replace(/\s+/g, " ").trim();
  const to = String(form.get("email") ?? "").trim().toLowerCase();
  const subjectTpl = String(form.get("subject") ?? "").trim();
  const messageTpl = String(form.get("message") ?? "").trim();
  if (!judge) return { error: "Enter the judge's name." };
  if (!emailAddress.test(to)) return { error: "Enter a valid email address for the judge." };
  const cc = splitEmails(String(form.get("cc") ?? "")).filter((e) => e !== to);
  const badCc = cc.find((e) => !emailAddress.test(e));
  if (badCc) return { error: `CC: "${badCc}" is not a valid email address.` };
  if (cc.length > 10) return { error: "CC up to 10 addresses." };
  if (!subjectTpl || subjectTpl.length > 200) return { error: "The subject must be 1 to 200 characters." };
  if (!messageTpl || messageTpl.length > 6000) return { error: "The message must be 1 to 6,000 characters." };
  const [comp] = await requireDb().select().from(s.competitions).where(eq(s.competitions.name, name)).limit(1);
  if (!comp) return { error: "Choose a competition." };

  const focals = focalsOf(comp);
  const vars = { judge, competition: comp.name, focals };
  const subject = fillJudgeTemplate(subjectTpl, vars);
  const settings = await getSettings();
  const html = judgeEmail(
    { origin: await passOrigin(), social: settings.social_links },
    { subject, message: fillJudgeTemplate(messageTpl, vars, true), competition: comp.name, rulebook: comp.rulebook, focals },
  );
  const sent = await sendEmail({ to, cc, subject, html, replyTo: settings.inboxes.competitions }, { kind: "judge", label: `Judge invitation · ${comp.name} · ${judge}` });
  await logActivity(me, "Sent judge email", comp.name, `${judge} <${to}>: ${subject}${cc.length ? ` (cc ${cc.join(", ")})` : ""}`);
  revalidatePath("/admin/judges");
  revalidatePath("/admin/outbox");
  return sent ? { ok: `Invitation sent to ${judge} (${to})${cc.length ? `, cc ${cc.join(", ")}` : ""}. Review it in Sent emails.` } : { error: "The email could not be sent — see Sent emails for the reason." };
}


/* ------------------------------ bulk email ------------------------------ */

// Registration types that may NOT be bulk-emailed as a group (volunteers go by role; contact messages aren't recipients).
const BULK_EXCLUDED_TYPES = new Set<string>(["volunteer", "contact"]);

/** Collects the recipient list for a bulk email: a website group (volunteer role or registration type), or a pasted/uploaded list. */
async function bulkRecipients(form: FormData) {
  const mode = String(form.get("mode") ?? "list");
  if (mode === "group") {
    const group = String(form.get("group") ?? "");
    const includeArchived = form.get("includeArchived") === "on";
    const skip = (includeArchived ? ["rejected"] : ["rejected", "archived"]) as SubmissionStatus[];

    let where;
    let label: string;
    if (group.startsWith("role:")) {
      const role = group.slice(5);
      if (!VOLUNTEER_ROLES.some((r) => r.name === role)) return { error: "Choose a recipient group." as const };
      where = and(eq(s.submissions.type, "volunteer"), eq(s.submissions.subject, role), notInArray(s.submissions.status, skip));
      label = `${role} volunteers`;
    } else if (group.startsWith("type:")) {
      const type = group.slice(5);
      if (!(type in TYPE_LABELS) || BULK_EXCLUDED_TYPES.has(type)) return { error: "Choose a recipient group." as const };
      where = and(eq(s.submissions.type, type as SubmissionType), notInArray(s.submissions.status, skip));
      label = TYPE_LABELS[type as SubmissionType];
    } else {
      return { error: "Choose a recipient group." as const };
    }

    const rows = await requireDb().select({ email: s.submissions.email }).from(s.submissions).where(where);
    const seen = new Set<string>();
    const valid: string[] = [];
    for (const r of rows) {
      const e = fixEmailTypo(r.email);
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && !seen.has(e)) {
        seen.add(e);
        valid.push(e);
      }
    }
    if (!valid.length) return { error: `No valid email addresses found for ${label}.` as const };
    return { recipients: valid, label };
  }
  const parsed = parseRecipients(String(form.get("recipients") ?? ""));
  if (!parsed.valid.length) return { error: "No valid email addresses in the list." as const };
  return { recipients: parsed.valid, label: "pasted list" as string };
}

/** Sends a bulk email (one per recipient) now and logs each. */
export async function sendBulkEmail(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const subject = String(form.get("subject") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  if (!subject || subject.length > 200) return { error: "The subject must be 1 to 200 characters." };
  if (!message || message.length > 8000) return { error: "The message must be 1 to 8,000 characters." };
  const r = await bulkRecipients(form);
  if ("error" in r) return { error: r.error };
  if (r.recipients.length > 5000) return { error: "That is more than 5,000 recipients in one send; split it up." };

  const settings = await getSettings();
  const html = bulkEmail({ origin: await passOrigin(), social: settings.social_links }, { subject, message });
  const mails = r.recipients.map((to) => ({ to, subject, html, replyTo: settings.inboxes.info }));
  const { sent } = await sendEmails(mails, { kind: "bulk", label: `Bulk email · ${subject} · ${r.recipients.length} to ${r.label}` });
  await logActivity(me, "Sent bulk email", subject, `${sent}/${mails.length} to ${r.label}`);
  revalidatePath("/admin/outbox");
  revalidatePath("/admin", "layout");
  return { ok: `Sent ${sent} email${sent === 1 ? "" : "s"} to ${r.label}. Review them in Sent emails.` };
}

/* ------------------------------ invitations ------------------------------ */

/** Sends an official invitation (personalised per recipient) now, and logs each. Each line is an email, or "Name, email". */
export async function sendInvitations(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const subject = String(form.get("subject") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  if (!subject || subject.length > 200) return { error: "The subject must be 1 to 200 characters." };
  if (!message || message.length > 8000) return { error: "The message must be 1 to 8,000 characters." };
  const parsed = parsePassList(String(form.get("recipients") ?? ""));
  if (!parsed.entries.length) return { error: 'Add at least one recipient (an email, or "Name, email").' };
  if (parsed.entries.length > 500) return { error: "That is more than 500 recipients in one send; split it up." };
  const cc = splitEmails(String(form.get("cc") ?? ""));

  const settings = await getSettings();
  const ctx = { origin: await passOrigin(), social: settings.social_links };
  const mails = parsed.entries.map((r) => {
    const name = r.name ?? "";
    return {
      to: r.email,
      cc: cc.length ? cc : undefined,
      subject: fillInvite(subject, { name }),
      html: bulkEmail(ctx, { subject: fillInvite(subject, { name }), message: fillInvite(message, { name }, true) }),
      replyTo: settings.inboxes.info,
    };
  });
  const { sent } = await sendEmails(mails, { kind: "invitation", label: `Invitation · ${subject} · ${parsed.entries.length} recipient${parsed.entries.length === 1 ? "" : "s"}` });
  await logActivity(me, "Sent invitations", subject, `${sent}/${mails.length}${cc.length ? `, cc ${cc.join(", ")}` : ""}`);
  revalidatePath("/admin/outbox");
  revalidatePath("/admin", "layout");
  return { ok: `Sent ${sent} invitation${sent === 1 ? "" : "s"}. Review them in Sent emails.` };
}

/* ---------------------------- pending backlog ---------------------------- */

/**
 * Delivers the backlog of emails that were queued before automatic sending was turned on and never approved
 * (sponsor/stall/startup confirmations, passes, and the rest). Records the result on each and sets the pass /
 * confirmation side-effects for the ones that go through, so they aren't sent twice.
 */
export async function sendPendingEmails() {
  const me = await requireAdmin();
  const db = requireDb();
  const rows = await db.select().from(s.emailOutbox).where(eq(s.emailOutbox.status, "pending"));
  if (!rows.length) return;
  const sentIds: number[] = [];
  const plain = rows.filter((r) => !r.cc?.length);
  const withCc = rows.filter((r) => r.cc?.length);
  for (let i = 0; i < plain.length; i += 100) {
    const chunk = plain.slice(i, i + 100);
    const r = await deliverEmailBatch(chunk.map((x) => ({ to: x.recipient, subject: x.subject, html: x.html, replyTo: x.replyTo ?? undefined })));
    await db.update(s.emailOutbox).set({ status: r.ok ? "sent" : "failed", sentAt: new Date(), error: r.ok ? null : (r.error ?? "Delivery failed").slice(0, 2000) }).where(inArray(s.emailOutbox.id, chunk.map((x) => x.id)));
    if (r.ok) sentIds.push(...chunk.map((x) => x.id));
    if (i + 100 < plain.length) await new Promise((res) => setTimeout(res, 1000));
  }
  for (const x of withCc) {
    const r = await deliverEmail({ to: x.recipient, cc: x.cc ?? undefined, subject: x.subject, html: x.html, replyTo: x.replyTo ?? undefined });
    await db.update(s.emailOutbox).set({ status: r.ok ? "sent" : "failed", sentAt: new Date(), error: r.ok ? null : (r.error ?? "Delivery failed").slice(0, 2000) }).where(eq(s.emailOutbox.id, x.id));
    if (r.ok) sentIds.push(x.id);
  }
  // Mark the passes and confirmations whose email went through, so nothing is re-sent.
  const sentRows = rows.filter((r) => sentIds.includes(r.id));
  const passIds = [...new Set(sentRows.flatMap((r) => r.passIds ?? []))];
  if (passIds.length) await db.update(s.passes).set({ emailedAt: new Date() }).where(and(inArray(s.passes.id, passIds), isNull(s.passes.emailedAt)));
  const subIds = [...new Set(sentRows.map((r) => r.confirmSubmissionId).filter((x): x is number => typeof x === "number"))];
  if (subIds.length) {
    await db
      .update(s.submissions)
      .set({ data: sql`${s.submissions.data} || jsonb_build_object('confirmationSentAt', ${new Date().toISOString()}::text)` })
      .where(inArray(s.submissions.id, subIds));
  }
  await logActivity(me, "Sent pending backlog", `${rows.length} queued`, `${sentIds.length} sent, ${rows.length - sentIds.length} failed`);
  revalidatePath("/admin/outbox");
  revalidatePath("/admin", "layout");
}
