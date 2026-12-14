import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { isCertificateKind, type CertificateKind } from "@/lib/certificateKinds";
import { candidatesFor, certificateSearchMatches, institutionFold, defaultKind, issueCertificates, parseSource, sourceParam } from "@/lib/certificates";

const cell = (value: unknown) => {
  const text = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

/**
 * CSV of the Certificates page's current list (same list, type, search and sent filter), with each person's
 * certificate link. Anyone without a certificate yet gets one (and so a link) without being emailed.
 */
export async function GET(req: NextRequest) {
  await requireAdmin();
  const sp = req.nextUrl.searchParams;
  const src = parseSource(sp.get("source") ?? "");
  if (!src) return new Response("Choose a list first.", { status: 400 });
  const kind: CertificateKind = isCertificateKind(sp.get("kind") ?? "") ? (sp.get("kind") as CertificateKind) : defaultKind(src);
  const q = (sp.get("q") ?? "").trim().slice(0, 100).toLowerCase();
  const sent = sp.get("sent") ?? "";
  const uni = sp.getAll("uni").map((u) => u.trim().toLowerCase()).filter(Boolean);

  const people = await candidatesFor(src);
  const certs = new Map((await issueCertificates(people, kind)).map((c) => [c.sourceKey, c]));
  const origin = process.env.SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin;
  const rows = people
    .map((p) => ({ p, c: certs.get(p.key) }))
    .filter(({ c }) => (sent === "yes" ? c?.emailedAt : sent === "no" ? !c?.emailedAt : true))
    .filter(({ p }) => !uni.length || uni.includes(institutionFold(p.institution)))
    .filter(({ p, c }) => certificateSearchMatches(q, [p.name, p.email, p.line, p.detail, c?.name ?? ""]));

  const header = ["name on certificate", "email", "line under the name", "details", "status", "certificate link", "emailed", "opened"];
  const lines = rows.map(({ p, c }) => [
    c?.name ?? p.name,
    c?.email || p.email,
    c ? (c.line ?? "") : p.line,
    p.detail,
    p.status.replace(/_/g, " "),
    c ? `${origin}/certificate/${c.token}` : "",
    c?.emailedAt?.toISOString() ?? "",
    c?.viewedAt?.toISOString() ?? "",
  ]);
  const name = `cye-certificates-${sourceParam(src).replace(/[^a-z0-9]+/gi, "-").toLowerCase()}${q ? `-${q.replace(/[^a-z0-9]+/g, "-")}` : ""}-${kind}.csv`;
  return new Response(`﻿${[header.map(cell).join(","), ...lines.map((l) => l.map(cell).join(","))].join("\r\n")}`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` },
  });
}
