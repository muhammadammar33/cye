import { EVENT } from "@/data/event";

/**
 * The official-invitation template. Placeholders are filled per recipient when the email is sent:
 * {name}, {date}, {venue}. Safe for server and browser (used by the form preview and the send action).
 */
export const INVITE_SUBJECT = "Invitation to Capital Youth Expo 2026";

export const INVITE_MESSAGE = `Dear {name},

On behalf of the organizing team of Capital Youth Expo 2026, it is our honour to extend this official invitation to you to join us at the expo on {date} at {venue}.

Capital Youth Expo 2026 is Islamabad's largest youth engagement platform, bringing together students, professionals and leaders across technology, business, the sciences, law and the arts. Your presence would add great value to the occasion, and we would be delighted to welcome you.

Kindly let us know your availability. For any coordination, please feel free to reach out to us.

We look forward to hosting you.

Warm regards,
Team Capital Youth Expo 2026`;

/**
 * Fills the placeholders; unknown ones are left as they are. With `bold`, each filled value is wrapped in
 * **double asterisks** so the email shows it in bold (used for the message, not the subject).
 */
export function fillInvite(text: string, v: { name: string }, bold = false) {
  const values: Record<string, string> = {
    name: v.name.trim() || "Sir / Madam",
    date: EVENT.date,
    venue: `${EVENT.venue}, ${EVENT.city}`,
  };
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? (bold ? `**${values[key]}**` : values[key]) : match));
}
