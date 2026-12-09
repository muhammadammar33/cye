"use server";

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/app/admin/actions";
import { logActivity } from "@/lib/admin/log";
import { requireAdmin } from "@/lib/auth";
import { CERTIFICATE_KINDS, isCertificateKind } from "@/lib/certificateKinds";
import { candidatesFor, emailCertificates, issueCertificates, issuedFor, manualPrefix, parseSource, sourceLabel } from "@/lib/certificates";
import { requireDb, schema as s } from "@/lib/db";
import { passOrigin } from "@/lib/passes";

/** Most certificates emailed per click (stays well inside the request time limit); click again for the rest. */
const BULK_LIMIT = 300;
const PAGE = "/admin/certificates";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Emails certificates to the selected people, or to everyone in the list who has not been sent one yet. */
export async function sendCertificates(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const src = parseSource(String(form.get("source") ?? ""));
  const kind = String(form.get("kind") ?? "");
  if (!src || !isCertificateKind(kind)) return { error: "Choose a list and a certificate type first." };
  const lineRaw = String(form.get("line") ?? "").trim().slice(0, 160);
  const line = lineRaw || null;
  const mode = form.get("mode") === "unsent" ? "unsent" : "selected";
  const people = await candidatesFor(src);
  let targets = people;
  if (mode === "selected") {
    const keys = new Set(form.getAll("key").map(String));
    targets = people.filter((p) => keys.has(p.key));
    if (!targets.length) return { error: "Select at least one person." };
  } else {
    const issued = await issuedFor(people.map((p) => p.key), kind);
    targets = people.filter((p) => !issued.get(p.key)?.emailedAt);
    if (!targets.length) return { ok: "Everyone in this list has already been sent this certificate." };
  }
  const batch = targets.slice(0, BULK_LIMIT);
  const issued = await issueCertificates(batch, kind, line);
  // People with no email yet (winners not found in the registrations) are skipped until an admin adds one.
  const certs = issued.filter((c) => EMAIL.test(c.email));
  const skipped = issued.length - certs.length;
  if (!certs.length) return { error: "No email address for the selected people yet. Use Edit to add one." };
  const sent = await emailCertificates(certs, await passOrigin());
  const label = `${CERTIFICATE_KINDS[kind].label} · ${sourceLabel(src)}`;
  await logActivity(me, "Sent certificates", label, `${sent} of ${batch.length} emailed${line ? `; line: ${line}` : ""}`);
  revalidatePath(PAGE);
  const noEmail = skipped ? ` ${skipped} skipped: no email yet (use Edit to add one).` : "";
  if (sent < certs.length) return { error: `Emailed ${sent} of ${certs.length}. Some emails failed; see Sent emails, then try again.${noEmail}` };
  const left = targets.length - batch.length;
  return { ok: `Emailed ${sent} certificate${sent === 1 ? "" : "s"}.${left ? ` ${left} more still to send — click again.` : ""}${noEmail}` };
}

/** Saves a corrected name or line for one person's certificate (creating it if needed) without emailing it. */
export async function saveCertificate(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const src = parseSource(String(form.get("source") ?? ""));
  const kind = String(form.get("kind") ?? "");
  const key = String(form.get("key") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const line = String(form.get("line") ?? "").trim().slice(0, 160);
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  if (!src || !isCertificateKind(kind)) return { error: "Invalid list." };
  if (!name) return { error: "Enter the name for the certificate." };
  if (email && !EMAIL.test(email)) return { error: "Enter a valid email." };
  const person = (await candidatesFor(src)).find((p) => p.key === key);
  if (!person) return { error: "This person is no longer in the list." };
  const [cert] = await issueCertificates([person], kind);
  await requireDb()
    .update(s.certificates)
    .set({ name, line: line || null, ...(email ? { email } : {}) })
    .where(eq(s.certificates.id, cert.id));
  await logActivity(me, "Edited certificate", `${name} (${CERTIFICATE_KINDS[kind].label})`);
  revalidatePath(PAGE);
  return { ok: "Saved." };
}

/** Adds someone without a pass (e.g. a core team member) to the Core Team or Focal Persons list. Not emailed. */
export async function addCertificatePerson(_prev: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const src = parseSource(String(form.get("source") ?? ""));
  const kind = String(form.get("kind") ?? "");
  if (!src || src.kind !== "pass" || !isCertificateKind(kind)) return { error: "People can be added to the Core Team and Focal Persons lists only." };
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const line = String(form.get("line") ?? "").trim().slice(0, 160);
  if (!name) return { error: "Enter the name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email." };
  const key = `${manualPrefix(src.category)}${randomBytes(4).toString("hex")}`;
  await issueCertificates([{ key, name, email, line, detail: "", status: "" }], kind);
  await logActivity(me, "Added certificate person", `${name} <${email}> (${sourceLabel(src)})`);
  revalidatePath(PAGE);
  return { ok: `Added ${name}.` };
}

/** Removes a person added by hand (and their certificates). */
export async function removeCertificatePerson(key: string) {
  const me = await requireAdmin();
  if (!key.startsWith("manual:")) return;
  const rows = await requireDb().delete(s.certificates).where(eq(s.certificates.sourceKey, key)).returning();
  if (rows[0]) await logActivity(me, "Removed certificate person", `${rows[0].name} <${rows[0].email}>`);
  revalidatePath(PAGE);
}
