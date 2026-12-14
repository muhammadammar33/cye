/**
 * Competition participants added after registration closed (sent by the organisers). Each appears in
 * Admin > Certificates under their competition, alongside the paid registrations, and gets a Participation
 * certificate with the competition as the line under the name. `competition` must match the competition's name exactly.
 */
export const LATE_PARTICIPANTS: { name: string; competition: string; email?: string; institution?: string; detail?: string }[] = [
  { name: "Muhammad Rafay", competition: "Graphic Design", email: "nextgen.leaning@gmail.com", institution: "APSACS College", detail: "1st Year" },
];
