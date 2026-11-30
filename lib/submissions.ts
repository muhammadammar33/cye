import "server-only";
import { z } from "zod";
import type { SubmissionType } from "@/lib/db/schema";
import type { RegistrationKey } from "@/lib/defaults";
import type { Competition } from "@/lib/content";
import { GENDERS, LAWYERS_CONFERENCE, MEDICAL_CONFERENCE, MEMBERSHIP_ORGS, TALENT_LEVELS } from "@/data/event";
import { checkResult, ELIGIBLE_PERCENT, RESULT_TYPES } from "@/lib/eligibility";
import { CHOICE_FIELDS, choiceFor } from "@/lib/competitionOptions";

const text = (max = 200) => z.string().trim().min(1, "Required").max(max);
const optional = (max = 500) => z.string().trim().max(max).optional().or(z.literal("")).transform((v) => v || undefined);
const email = z.string().trim().toLowerCase().email("Enter a valid email").max(200);
const phone = z.string().trim().min(7, "Enter a valid phone number").max(30);
const url = z.string().trim().url("Enter a full link starting with https://").max(500);
const consent = z.union([z.literal("on"), z.literal(true), z.literal("true")], { message: "Please confirm" });
const longText = (max = 5000) => z.string().trim().min(1, "Required").max(max);

const consents = { consent_accuracy: consent, consent_rules: consent };
const gender = z.enum(GENDERS, { message: "Select a gender" });

/** One team member; also used when an admin adds a member to a registered team. */
export const member = z.object({ name: text(), email, phone, institution: text(), gender });

export const SCHEMAS = {
  competition: z.object({
    competition: text(),
    size: z.coerce.number().int().min(1).max(10),
    team: optional(120),
    level: text(),
    idNumber: text(40),
    language: optional(20),
    artCategory: optional(40),
    /** A head ambassador's coupon code (checked against the database when the registration is saved). */
    coupon: optional(40),
    members: z.array(member).min(1).max(10),
    ...consents,
  }),
  project: z.object({
    title: text(), vertical: text(), institution: text(), name: text(), email, phone, gender,
    members: optional(500), description: longText(), document: url,
    video: url.optional().or(z.literal("")), website: url.optional().or(z.literal("")),
    ...consents,
  }),
  startup: z.object({
    startup: text(), name: text(), email, phone, gender, sector: text(), stage: text(),
    team: z.coerce.number().int().min(1).max(500), website: url.optional().or(z.literal("")),
    deck: url, description: longText(), ...consents,
  }),
  visitor: z.object({
    name: text(), email, phone, gender, age: z.coerce.number().int().min(5).max(120), institution: text(), level: text(), ...consents,
  }),
  ambassador: z.object({
    name: text(), email, phone, gender, institution: text(), program: text(), year: text(), city: text(), message: longText(),
  }),
  volunteer: z.object({
    name: text(), email, phone, gender, institution: text(), role: text(), availability: text(), message: longText(),
  }),
  sponsor: z.object({ name: text(), organization: text(), email, tier: text(), message: longText() }),
  contact: z.object({ name: text(), email, subject: text(), message: longText() }),
  talent: z.object({
    name: text(), email, phone, gender, institution: text(), city: text(),
    level: z.enum(TALENT_LEVELS as [string, ...string[]], { message: "Choose your class or level" }),
    resultType: z.enum(RESULT_TYPES, { message: "Choose marks or GPA" }),
    obtained: z.coerce.number().optional(), total: z.coerce.number().optional(),
    gpa: z.coerce.number().optional(), scale: z.coerce.number().optional(),
    ...consents,
  }),
  lawyers: z.object({
    name: text(), email, phone, gender,
    status: z.enum(LAWYERS_CONFERENCE.statuses, { message: "Choose law student, lawyer or other field" }),
    institution: text(),
    ...consents,
  }),
  membership: z.object({
    organization: z.enum(MEMBERSHIP_ORGS.map((o) => o.name) as [string, ...string[]], { message: "Choose an organization" }),
    name: text(), email, phone, gender,
    institution: text(),
    city: text(),
    level: optional(60),
    age: optional(10),
    guardian: optional(120),
    interests: optional(500),
    ...consents,
  }),
  medical: z.object({
    name: text(), email, phone, gender,
    status: z.enum(MEDICAL_CONFERENCE.statuses, { message: "Choose medical student, doctor or other field" }),
    institution: text(),
    ...consents,
  }),
  nasheed: z.object({
    name: text(), email, phone, gender, institution: text(), city: text(), ...consents,
  }),
} satisfies Record<SubmissionType, z.ZodType>;

/** Which registration switch in settings gates each form (sponsor/contact are always open). */
export const GATE: Partial<Record<SubmissionType, RegistrationKey>> = {
  competition: "competitions",
  project: "projects",
  startup: "startups",
  visitor: "visitors",
  ambassador: "ambassadors",
  volunteer: "volunteers",
  talent: "talent",
  lawyers: "lawyers",
  medical: "medical",
  membership: "membership",
  nasheed: "nasheed",
};

/** Settings inbox that receives the team notification for each form. */
export const INBOX: Record<SubmissionType, "competitions" | "projects" | "startups" | "visitors" | "ambassadors" | "volunteers" | "sponsors" | "info" | "talent" | "lawyers" | "medical" | "membership"> = {
  competition: "competitions",
  project: "projects",
  startup: "startups",
  visitor: "visitors",
  ambassador: "ambassadors",
  volunteer: "volunteers",
  sponsor: "sponsors",
  contact: "info",
  talent: "talent",
  lawyers: "lawyers",
  medical: "medical",
  membership: "membership",
  nasheed: "info",
};

export const TYPE_LABELS: Record<SubmissionType, string> = {
  competition: "Competition registration",
  project: "Project submission",
  startup: "Startup submission",
  visitor: "Visitor pass",
  ambassador: "Campus Ambassador application",
  volunteer: "Volunteer application",
  sponsor: "Sponsor / stall enquiry",
  contact: "Contact message",
  talent: "Talent Tribute application",
  lawyers: "Lawyers Conference registration",
  medical: "Medical Conference registration",
  membership: "Membership form",
  nasheed: "Nasheed Night registration",
};

export type Normalized = {
  name: string;
  email: string;
  phone?: string;
  institution?: string;
  gender?: string;
  subject?: string;
  data: Record<string, unknown>;
};

/** Pulls the columns we index on out of a validated payload. */
export function normalize(type: SubmissionType, raw: Record<string, unknown>, competitions: Competition[]): Normalized | { error: string } {
  const parsed = SCHEMAS[type].safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: `${issue.path.join(".") || "form"}: ${issue.message}` };
  }
  const d = parsed.data as Record<string, unknown>;
  for (const key of Object.keys(consents)) delete d[key];

  switch (type) {
    case "competition": {
      const c = d as z.infer<typeof SCHEMAS.competition>;
      const comp = competitions.find((x) => x.name === c.competition);
      if (!comp) return { error: "competition: Unknown competition" };
      if (comp.onSpot) return { error: `competition: ${comp.name} has no online registration. Entries are taken on the spot on event day.` };
      if (comp.registrationClosed) return { error: `competition: Registration for ${comp.name} is closed.` };
      if (c.size < comp.teamMin || c.size > comp.teamMax) return { error: `size: ${comp.name} allows ${comp.teamMin} to ${comp.teamMax} members` };
      if (c.members.length !== c.size) return { error: "members: Add details for every team member" };
      if (c.size > 1 && !c.team) return { error: "team: Team name is required" };
      const choice = choiceFor(comp.name);
      if (choice && !choice.options.includes(c[choice.field] ?? "")) return { error: `${choice.field}: ${choice.prompt}` };
      // Keep only the choice this competition asks for.
      for (const field of CHOICE_FIELDS) if (field !== choice?.field) delete d[field];
      const lead = c.members[0];
      return { name: lead.name, email: lead.email, phone: lead.phone, institution: lead.institution, gender: lead.gender, subject: comp.name, data: { ...d, fee: comp.fee } };
    }
    case "project":
      return { name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string, institution: d.institution as string, subject: d.title as string, data: d };
    case "startup":
      return { name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string, institution: d.startup as string, subject: d.startup as string, data: d };
    case "sponsor":
      return { name: d.name as string, email: d.email as string, institution: d.organization as string, subject: d.tier as string, data: d };
    case "contact":
      return { name: d.name as string, email: d.email as string, subject: d.subject as string, data: d };
    case "volunteer":
      return { name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string, institution: d.institution as string, subject: d.role as string, data: d };
    case "ambassador":
      return { name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string, institution: d.institution as string, subject: d.program as string, data: d };
    case "talent": {
      // Recompute eligibility here; the browser's check is only a convenience.
      const check = checkResult(d as { resultType: string });
      if (!check.ok) return { error: `result: ${check.error}` };
      if (!check.eligible) return { error: `result: Talent Tribute needs ${ELIGIBLE_PERCENT}% or above. Your result works out to ${check.percent}%.` };
      const kept = d.resultType === "Marks" ? { obtained: d.obtained, total: d.total } : { gpa: d.gpa, scale: d.scale };
      const { obtained: _o, total: _t, gpa: _g, scale: _s, ...rest } = d;
      void _o; void _t; void _g; void _s;
      return {
        name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string,
        institution: d.institution as string, subject: `${d.level} · ${check.percent}%`,
        data: { ...rest, ...kept, percentage: check.percent },
      };
    }
    case "lawyers":
    case "medical":
      return { name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string, institution: d.institution as string, subject: d.status as string, data: d };
    case "membership":
      return { name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string, institution: d.institution as string, subject: d.organization as string, data: d };
    case "visitor":
      return { name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string, institution: d.institution as string, subject: d.level as string, data: d };
    case "nasheed":
      return { name: d.name as string, email: d.email as string, phone: d.phone as string, gender: d.gender as string, institution: d.institution as string, subject: d.city as string, data: d };
  }
}
