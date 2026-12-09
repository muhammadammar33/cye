import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { CertificateView } from "@/components/certificate/CertificateView";
import { isCertificateKind } from "@/lib/certificateKinds";
import { certificateByToken, isCertificateCancelled, markCertificateViewed } from "@/lib/certificates";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const cert = await certificateByToken((await params).token);
  return { title: cert ? `${cert.name} | Certificate | Capital Youth Expo 2026` : "Certificate | Capital Youth Expo 2026", robots: { index: false, follow: false } };
}

/** A person's certificate, from the link in their email. */
export default async function CertificatePage({ params }: { params: Promise<{ token: string }> }) {
  const cert = await certificateByToken((await params).token);
  if (!cert || !isCertificateKind(cert.kind)) notFound();
  if (await isCertificateCancelled(cert)) {
    return (
      <main className="grid min-h-[60vh] place-items-center px-4 py-16 text-center">
        <div className="max-w-md">
          <h1 className="font-heading text-2xl font-black text-cye-blue">This certificate link is no longer valid</h1>
          <p className="mt-3 text-slate-600">Competition certificates are issued only to registrations with a verified payment. If you think this is a mistake, please contact the Capital Youth Expo team.</p>
        </div>
      </main>
    );
  }
  if (!cert.viewedAt) after(() => markCertificateViewed(cert.id));
  return <CertificateView name={cert.name} line={cert.line} kind={cert.kind} />;
}
