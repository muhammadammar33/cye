import { boolean, index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const SUBMISSION_TYPES = [
  "competition",
  "project",
  "startup",
  "visitor",
  "ambassador",
  "volunteer",
  "sponsor",
  "contact",
  "talent",
  "lawyers",
  "medical",
  "membership",
  "nasheed",
] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const SUBMISSION_STATUSES = ["new", "in_review", "contacted", "approved", "rejected", "archived"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const submissionType = pgEnum("submission_type", SUBMISSION_TYPES);
export const submissionStatus = pgEnum("submission_status", SUBMISSION_STATUSES);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** "admin": the whole dashboard. "gate": only the event-day gate scanner. */
  role: text("role").default("admin").notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  ...timestamps,
});

export const submissions = pgTable(
  "submissions",
  {
    id: serial("id").primaryKey(),
    type: submissionType("type").notNull(),
    status: submissionStatus("status").default("new").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    institution: text("institution"),
    /** "Male" | "Female"; empty for older submissions until an admin sets it. */
    gender: text("gender"),
    /** Competition payment check: "Confirmed" | "Unpaid" | "Fake"; empty until an admin checks it. */
    paymentStatus: text("payment_status"),
    /** Campus pre-event result for competitions that have one: "qualified" | "not_qualified" | "absent"; empty = pending. */
    preEventResult: text("pre_event_result"),
    /** Emails (lower case) of team members marked absent at the pre-event, when the rest of the team attended. */
    preEventAbsent: jsonb("pre_event_absent").$type<string[]>(),
    // What the submission is about: competition name, project title, sponsor tier, subject line...
    subject: text("subject"),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    notes: text("notes"),
    ip: text("ip"),
    ...timestamps,
  },
  (t) => [index("submissions_type_idx").on(t.type), index("submissions_status_idx").on(t.status), index("submissions_created_idx").on(t.createdAt)],
);

const content = {
  sortOrder: integer("sort_order").default(0).notNull(),
  active: boolean("active").default(true).notNull(),
  ...timestamps,
};

export const competitions = pgTable("competitions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  vertical: text("vertical").notNull(),
  audience: text("audience").notNull(),
  fee: text("fee").notNull(),
  teamMin: integer("team_min").default(1).notNull(),
  teamMax: integer("team_max").default(1).notNull(),
  description: text("description").notNull(),
  /** Link to the competition's rule book PDF, e.g. /rulebooks/01-robo-war.pdf */
  rulebook: text("rulebook"),
  /** Competition focal person shown to participants, e.g. "Syed Hamza Ali" and "+92 349 9181998". */
  focalName: text("focal_name"),
  focalPhone: text("focal_phone"),
  /** Optional second focal person, shown next to the first. */
  focalName2: text("focal_name_2"),
  focalPhone2: text("focal_phone_2"),
  /** Prize money for 1st, 2nd and 3rd place, e.g. "PKR 50,000". Empty ones are hidden. */
  prize1: text("prize_1"),
  prize2: text("prize_2"),
  prize3: text("prize_3"),
  /** Teams are shortlisted at campus pre-events; Competitor passes go only to teams marked Qualified. */
  preEvent: boolean("pre_event").default(false).notNull(),
  /** Entries are taken on the spot on event day: no online registration (the card shows a note instead). */
  onSpot: boolean("on_spot").default(false).notNull(),
  /** Registration is closed: the competition stays on the website but shows "Registration closed" and takes no new entries. */
  registrationClosed: boolean("registration_closed").default(false).notNull(),
  ...content,
});

export const guests = pgTable("guests", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  photo: text("photo"),
  ...content,
});

/** Campus ambassadors shown on /ambassadors, grouped by institute. */
export const ambassadors = pgTable("ambassadors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  institute: text("institute").notNull(),
  /** "Head Ambassador" or "Co-Ambassador". */
  role: text("role").notNull(),
  /** Shown (with a WhatsApp link) for head ambassadors only. */
  phone: text("phone"),
  photo: text("photo"),
  /** Head ambassadors' coupon code, e.g. CYE-NUST: 10% off a competition registration fee. Stored in capitals. */
  coupon: text("coupon").unique(),
  ...content,
});

export const advisoryMembers = pgTable("advisory_members", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  photo: text("photo"),
  bio: text("bio").notNull(),
  ...content,
});

export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  photo: text("photo"),
  featured: boolean("featured").default(false).notNull(),
  ...content,
});

export const tiers = pgTable("tiers", {
  id: serial("id").primaryKey(),
  kind: text("kind").$type<"sponsorship" | "stall">().notNull(),
  name: text("name").notNull(),
  price: text("price").notNull(),
  benefits: jsonb("benefits").$type<string[]>().notNull(),
  highlight: boolean("highlight").default(false).notNull(),
  ...content,
});

export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  phones: jsonb("phones").$type<string[]>().notNull(),
  email: text("email").notNull(),
  ...content,
});

/**
 * A log of every email the site sends. Each row records the result: 'sent', or 'failed' with the reason in
 * `error`. The Sent emails page shows this log so an admin can review what went out. Rows sharing a batchId
 * were produced together (e.g. a bulk pass send).
 */
export const emailOutbox = pgTable(
  "email_outbox",
  {
    id: serial("id").primaryKey(),
    batchId: text("batch_id").notNull(),
    kind: text("kind").notNull(),
    label: text("label").notNull(),
    recipient: text("recipient").notNull(),
    cc: jsonb("cc").$type<string[]>(),
    subject: text("subject").notNull(),
    html: text("html").notNull(),
    replyTo: text("reply_to"),
    /** Passes whose emailed_at is cleared if this email is skipped (so they can be re-sent). */
    passIds: jsonb("pass_ids").$type<number[]>(),
    /** Submission whose data.confirmationSentAt is cleared if this confirmation is skipped. */
    confirmSubmissionId: integer("confirm_submission_id"),
    status: text("status").default("pending").notNull(),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
  },
  (t) => [index("email_outbox_status_idx").on(t.status), index("email_outbox_batch_idx").on(t.batchId)],
);

/**
 * Post-event attendance forms for volunteers (one per team), used to decide who gets a certificate. Each entry is
 * matched to the volunteer's original registration by email or phone when the admin page is viewed; `submissionId`
 * is set only when an admin links an entry to a registration by hand.
 */
export const volunteerAttendance = pgTable(
  "volunteer_attendance",
  {
    id: serial("id").primaryKey(),
    /** Team slug, e.g. "operations" (see VOLUNTEER_TEAMS). */
    team: text("team").notNull(),
    name: text("name").notNull(),
    /**
     * Stored in lower case. A second submission with the same email and name for the same team updates the first; a
     * different name with the same email (friends sharing one email) is kept as its own entry.
     */
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    /** "What did you do at the event?" */
    work: text("work").notNull(),
    submissionId: integer("submission_id").references(() => submissions.id, { onDelete: "set null" }),
    ip: text("ip"),
    ...timestamps,
  },
  (t) => [index("volunteer_attendance_team_email_idx").on(t.team, t.email)],
);

/**
 * Certificates issued to participants, volunteers and other registrants. `sourceKey` ties a certificate to the
 * person it was made for ("sub:<submission id>:<email>" or "vol:<attendance id>"); a person can hold one certificate
 * of each kind (participation, appreciation, achievement). The public page is /certificate/<token>.
 */
export const certificates = pgTable(
  "certificates",
  {
    id: serial("id").primaryKey(),
    token: text("token").notNull().unique(),
    sourceKey: text("source_key").notNull(),
    /** "participation" | "appreciation" | "achievement" */
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    /** The line under the name, e.g. "Hackathon · Initial Commit" or "1st Position · Hackathon". */
    line: text("line"),
    emailedAt: timestamp("emailed_at", { withTimezone: true }),
    viewedAt: timestamp("viewed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("certificates_source_kind_idx").on(t.sourceKey, t.kind)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  ...timestamps,
});

/**
 * Event passes. Issued when an admin approves a submission (one per person: every competition team member
 * gets their own), or by hand for focal persons and the event team. The token is the secret in the pass link
 * and QR code; the code (e.g. CYE-V-00042) is what people read out at the gate.
 */
export const passes = pgTable(
  "passes",
  {
    id: serial("id").primaryKey(),
    token: text("token").notNull().unique(),
    code: text("code").unique(),
    category: text("category").notNull(),
    submissionId: integer("submission_id").references(() => submissions.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    /** What the pass is for, e.g. "Robo War · Team Steel Hawks" or "Focal person, Robo War". */
    detail: text("detail"),
    institution: text("institution"),
    issuedBy: text("issued_by"),
    emailedAt: timestamp("emailed_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    /** Team members who came in with the holder, counted at the gate (project and startup teams). */
    companions: integer("companions").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("passes_submission_idx").on(t.submissionId), index("passes_category_idx").on(t.category)],
);

/** Who did what in the admin dashboard. Name and email are copied in so entries survive an admin's removal. */
export const adminLogs = pgTable(
  "admin_logs",
  {
    id: serial("id").primaryKey(),
    adminId: integer("admin_id").references(() => admins.id, { onDelete: "set null" }),
    adminName: text("admin_name").notNull(),
    adminEmail: text("admin_email").notNull(),
    action: text("action").notNull(),
    target: text("target"),
    details: text("details"),
    ip: text("ip"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("admin_logs_created_idx").on(t.createdAt), index("admin_logs_admin_idx").on(t.adminId)],
);
