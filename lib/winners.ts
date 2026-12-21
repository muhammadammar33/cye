import "server-only";
import { and, notInArray } from "drizzle-orm";
import { ordinal, winnerSlug, WINNERS, type Winner } from "@/data/winners";
import { requireDb, schema as s } from "@/lib/db";

type Submission = typeof s.submissions.$inferSelect;
export type WinnerPerson = { key: string; name: string; email: string; line: string; detail: string; status: string; competition: string };

const norm = (v: unknown) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/^team /, "")
    .trim();
const tokens = (v: unknown) => norm(v).split(" ").filter(Boolean);

/** "M Saim" matches "Muhammad Saim"; "Mahween" matches "Mahween Fatima"; every word of the winner's name must be found. */
function sameName(winner: string, person: string) {
  const wt = tokens(winner);
  const pt = tokens(person);
  if (!wt.length || !pt.length) return false;
  return wt.every((w) => pt.some((p) => p === w || (w.length === 1 && p.startsWith(w)) || (w.length >= 5 && p.length >= 5 && (p.startsWith(w) || w.startsWith(p)))));
}
function sameTeam(a: unknown, b: unknown) {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  return x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)));
}

const data = (sub: Submission) => (sub.data ?? {}) as Record<string, unknown>;
const members = (sub: Submission) => (Array.isArray(data(sub).members) ? (data(sub).members as Record<string, unknown>[]) : []);
const category = (sub: Submission) => String(data(sub).language ?? data(sub).artCategory ?? "");

/** The registration a winner belongs to: by team name first, then by any named person, preferring the given category. */
function findRegistration(winner: Winner, regs: Submission[]): { sub: Submission; by: string } | null {
  const all = regs.filter((r) => (winner.project ? r.type === "project" : r.type === "competition" && winner.match.test(r.subject ?? "")));
  // A winner known by a common name ("Abdullah") is looked for at their institution first.
  const atInstitution = winner.institution ? all.filter((r) => winner.institution!.test(r.institution ?? "") || members(r).some((m) => winner.institution!.test(String(m.institution ?? "")))) : [];
  const inComp = atInstitution.length ? atInstitution : all;
  const tries = winner.category ? [inComp.filter((r) => category(r) === winner.category), inComp] : [inComp];
  for (const pool of tries) {
    if (winner.team) {
      const hit = pool.find((r) => (winner.project ? sameTeam(r.subject, winner.team) : sameTeam(data(r).team, winner.team)));
      if (hit) return { sub: hit, by: "team name" };
    }
    for (const name of winner.names) {
      const hit = pool.find((r) => sameName(name, r.name) || members(r).some((m) => sameName(name, String(m.name ?? ""))));
      if (hit) return { sub: hit, by: "name" };
    }
  }
  return null;
}

/** Certificate line, e.g. "1st Position · Hackathon · Initial Commit". */
function lineFor(winner: Winner, sub: Submission | null) {
  const cat = sub ? category(sub) : "";
  // Arts and Speech winners are labelled by the category they actually entered.
  const label =
    cat && winner.category && cat !== winner.category ? (/speech/i.test(winner.competition) ? `${cat} Speech` : cat) : winner.competition;
  const team = (sub && !winner.project ? String(data(sub).team ?? "").trim() : sub && winner.project ? (sub.subject ?? "") : "") || (winner.people && winner.team ? `Team ${winner.team}` : "");
  return [winner.position ? `${ordinal(winner.position)} Position` : null, label, team || null].filter(Boolean).join(" · ");
}

/** Everyone who gets a winner's certificate: each member of each winning team, or the winner alone if not found. */
export async function winnerPeople(slug = ""): Promise<WinnerPerson[]> {
  const list = WINNERS.filter((w) => !slug || winnerSlug(w.competition) === slug);
  const regs = await requireDb()
    .select()
    .from(s.submissions)
    .where(and(notInArray(s.submissions.type, ["contact", "sponsor"]), notInArray(s.submissions.status, ["rejected"])));
  const relevant = regs.filter((r) => r.type === "competition" || r.type === "project");
  const out: WinnerPerson[] = [];
  const seen = new Set<string>();
  for (const winner of list) {
    const found = findRegistration(winner, relevant);
    const line = lineFor(winner, found?.sub ?? null);
    const place = winner.position ? `${ordinal(winner.position)} · ${winner.competition}` : `${winner.competition} (position to confirm)`;
    const status = winner.position ? `Matched by ${found?.by}` : "Position to confirm: edit the line";
    if (winner.people?.length) {
      // The organisers named exactly who placed: use them, whatever the registration's member list says.
      for (const p of winner.people) {
        const email = p.email.trim().toLowerCase();
        const key = `win:${found?.sub.id ?? `listed:${winnerSlug(winner.competition)}`}:${email}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
          key,
          name: p.name,
          email,
          line,
          detail: found ? `${place} · Reg. #${found.sub.id}` : place,
          status: found ? `Listed by organisers (registration matched by ${found.by})` : "Listed by organisers",
          competition: winner.competition,
        });
      }
    } else if (found && !winner.project) {
      for (const m of members(found.sub)) {
        const email = String(m.email ?? "").trim().toLowerCase();
        const name = String(m.name ?? "").trim();
        const key = `win:${found.sub.id}:${email}`;
        if (!name || !email || seen.has(key)) continue;
        seen.add(key);
        out.push({ key, name, email, line, detail: `${place} · Reg. #${found.sub.id}`, status: winner.position ? status : "Position to confirm: edit the line", competition: winner.competition });
      }
    } else if (found) {
      const key = `win:${found.sub.id}:${found.sub.email.trim().toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ key, name: found.sub.name, email: found.sub.email.trim().toLowerCase(), line, detail: `${place} · Project #${found.sub.id} (team lead)`, status, competition: winner.competition });
    } else {
      const who = winner.names[0] ?? winner.team ?? "Winner";
      const key = `win:none:${winnerSlug(winner.competition)}:${winner.position ?? 0}:${norm(winner.team ?? who).replace(/ /g, "-")}`;
      out.push({
        key,
        name: winner.team && !winner.names.length ? `Team ${winner.team}` : who,
        email: "",
        line,
        detail: place,
        status: "Not found in registrations: use Edit to add the name and email",
        competition: winner.competition,
      });
    }
  }
  return out;
}

/** Competitions with winners, for the source picker. */
export function winnerCompetitions() {
  const names = [...new Set(WINNERS.map((w) => w.competition))];
  return names.map((name) => ({ slug: winnerSlug(name), name }));
}
