import type { Metadata } from "next";
import { CertificateView } from "@/components/certificate/CertificateView";
import { requireAdmin } from "@/lib/auth";
import { isCertificateKind } from "@/lib/certificateKinds";

export const metadata: Metadata = { title: "Certificate preview | CYE 2026", robots: { index: false, follow: false } };

/** Admin preview of a certificate before it is sent: /admin/certificate-preview?name=&line=&kind= */
export default async function CertificatePreviewPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const p = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
  const kind = isCertificateKind(one(p.kind)) ? one(p.kind) : "participation";
  return <CertificateView name={one(p.name).slice(0, 120) || "Participant Name"} line={one(p.line).slice(0, 160) || null} kind={kind as "participation"} note="Preview" />;
}
