import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { CertificateView } from "@/components/certificate/CertificateView";
import { isCertificateKind } from "@/lib/certificateKinds";
import { certificateByToken, markCertificateViewed } from "@/lib/certificates";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const cert = await certificateByToken((await params).token);
  return { title: cert ? `${cert.name} | Certificate | Capital Youth Expo 2026` : "Certificate | Capital Youth Expo 2026", robots: { index: false, follow: false } };
}

/** A person's certificate, from the link in their email. */
export default async function CertificatePage({ params }: { params: Promise<{ token: string }> }) {
  const cert = await certificateByToken((await params).token);
  if (!cert || !isCertificateKind(cert.kind)) notFound();
  if (!cert.viewedAt) after(() => markCertificateViewed(cert.id));
  return <CertificateView name={cert.name} line={cert.line} kind={cert.kind} />;
}
