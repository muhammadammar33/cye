/**
 * Participants added after registration closed (sent by the organisers). Each appears in Admin > Certificates under
 * their competition (`competition`, which must match the competition's name exactly) or registration form (`form`),
 * alongside the registrations there, and gets a Participation certificate. `line` is the line under the name; it
 * defaults to the competition's name or the form's usual line.
 */
export type LateParticipant = {
  name: string;
  competition?: string;
  form?: "project";
  line?: string;
  email?: string;
  institution?: string;
  /** Shown in the admin list only, e.g. "Team leader" or the year of study. */
  detail?: string;
};

export const LATE_PARTICIPANTS: LateParticipant[] = [
  { name: "Muhammad Rafay", competition: "Graphic Design", email: "nextgen.leaning@gmail.com", institution: "APSACS College", detail: "1st Year" },
  // Sent on 8 Dec 2026.
  { name: "Muhammad Rubaan Waqar", competition: "Speech (English / Urdu)", line: "English Speech" },
  { name: "Muhammad Saad Cheema", form: "project", line: "Project Exhibition · Nisaab", detail: "Team leader" },
  { name: "Fatin Khan Jadoon", form: "project", line: "Project Exhibition · Nisaab" },
  { name: "Ayan Sadiq", form: "project", line: "Project Exhibition · Nisaab" },
  { name: "Muhammad Abdullah Awan", form: "project", line: "Talent Exhibition · Mass Spectrometer and its Software", detail: "Team leader" },
  { name: "Ali Hassan", form: "project", line: "Talent Exhibition · Mass Spectrometer and its Software" },
  { name: "Syed Aizaz Hussain Shah", form: "project", line: "Talent Exhibition · Mass Spectrometer and its Software" },
];
