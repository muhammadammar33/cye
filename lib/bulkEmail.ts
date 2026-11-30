/** Recipient-list parsing for the admin Bulk email tool. Browser-safe (used by the form preview and the server). */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Common misspellings of popular mail domains seen in volunteer sign-ups (transpositions, dropped/extra letters).
const DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmail.om": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmaail.com": "gmail.com",
  "gmails.com": "gmail.com",
  "gmil.com": "gmail.com",
  "gmeil.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmil.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
  "yahou.com": "yahoo.com",
  "iclod.com": "icloud.com",
  "icloud.co": "icloud.com",
};

/** Fixes the common address typos seen in volunteer sign-ups (gmial/gamil/gnail, .con, a doubled gmail.com). */
export function fixEmailTypo(raw: string): string {
  let e = raw.trim().toLowerCase();
  // A domain that repeats, e.g. "name@gmail.comgmail.com" or "name@gmail.com@gmail.com".
  e = e.replace(/@([a-z0-9.-]+?\.[a-z]{2,})(?:@?\1)+$/i, "@$1");
  const at = e.lastIndexOf("@");
  if (at === -1) return e;
  let local = e.slice(0, at);
  let domain = e.slice(at + 1);
  domain = domain
    .replace(/^g[a-z]*mail\.com$/i, "gmail.com") // extra/missing letters around "mail": ggmail, gmmail, goglemail
    .replace(/^gmail\.(con|co|comm|cm|om|cpm|vom|clm)$/i, "gmail.com")
    .replace(/^(hotmail|outlook|yahoo|icloud)\.(con|comm|cm|om|co)$/i, "$1.com")
    .trim();
  if (DOMAIN_TYPOS[domain]) domain = DOMAIN_TYPOS[domain];
  local = local.replace(/\.$/, "");
  return `${local}@${domain}`;
}

export type ParsedRecipients = {
  valid: string[];
  fixed: { from: string; to: string }[];
  invalid: string[];
  duplicates: number;
};

/** One pass recipient: an email, with an optional name when the line is written "Name, email" or "Name <email>". */
export type PassEntry = { name: string | null; email: string };
export type ParsedPassList = { entries: PassEntry[]; invalid: string[]; duplicates: number };

const EMAIL_IN_LINE = /[^\s,;<>]+@[^\s,;<>]+\.[^\s,;<>]+/;

/**
 * Parses a pasted pass list, one recipient per line. Each line is either a bare email, or a name and email
 * written "Name, email", "Name <email>" or "Name email". The email's typos are fixed; the rest is the name.
 */
export function parsePassList(text: string): ParsedPassList {
  const seen = new Set<string>();
  const entries: PassEntry[] = [];
  const invalid: string[] = [];
  let duplicates = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(EMAIL_IN_LINE);
    if (!match) {
      invalid.push(line);
      continue;
    }
    const email = fixEmailTypo(match[0]);
    if (!EMAIL.test(email)) {
      invalid.push(line);
      continue;
    }
    const name = line.replace(match[0], " ").replace(/[,;<>]/g, " ").replace(/\s+/g, " ").trim() || null;
    if (seen.has(email)) {
      duplicates++;
      continue;
    }
    seen.add(email);
    entries.push({ name, email });
  }
  return { entries, invalid, duplicates };
}

/** Splits pasted text (any separators) into a clean, de-duplicated recipient list, fixing obvious typos. */
export function parseRecipients(text: string): ParsedRecipients {
  const tokens = text.split(/[\s,;]+/).map((t) => t.trim()).filter(Boolean);
  const seen = new Set<string>();
  const valid: string[] = [];
  const fixed: { from: string; to: string }[] = [];
  const invalid: string[] = [];
  let duplicates = 0;
  for (const token of tokens) {
    const original = token.toLowerCase();
    const fixedEmail = fixEmailTypo(token);
    if (!EMAIL.test(fixedEmail)) {
      invalid.push(token);
      continue;
    }
    if (fixedEmail !== original) fixed.push({ from: token, to: fixedEmail });
    if (seen.has(fixedEmail)) {
      duplicates++;
      continue;
    }
    seen.add(fixedEmail);
    valid.push(fixedEmail);
  }
  return { valid, fixed, invalid, duplicates };
}
