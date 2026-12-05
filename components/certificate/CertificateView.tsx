import Link from "next/link";
import { Certificate } from "@/components/certificate/Certificate";
import { PrintButton } from "@/components/certificate/PrintButton";
import type { CertificateKind } from "@/lib/certificateKinds";

/** A certificate on its own page, with a download (print to PDF) bar that is hidden when printing. */
export function CertificateView({ name, line, kind, note }: { name: string; line?: string | null; kind: CertificateKind; note?: string }) {
  return (
    <div className="certificate-page min-h-dvh bg-slate-200/70 px-3 py-6 sm:px-6 sm:py-10">
      <style>{`
        @page { size: A4 landscape; margin: 0; }
        @media print {
          html, body { background: #fff !important; }
          .certificate-page { padding: 0 !important; background: #fff !important; min-height: 0 !important; }
          .certificate-page .no-print { display: none !important; }
          .certificate-page .certificate-frame { width: 297mm !important; max-width: none !important; box-shadow: none !important; margin: 0 !important; border-radius: 0 !important; }
          nextjs-portal { display: none !important; }
        }
      `}</style>
      <div className="no-print mx-auto mb-5 flex max-w-5xl flex-col items-center justify-between gap-3 sm:flex-row">
        <Link href="/" className="font-heading text-sm font-extrabold text-cye-blue">
          Capital Youth Expo 2026
        </Link>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {note ? <span className="text-xs text-slate-500">{note}</span> : null}
          <PrintButton />
        </div>
      </div>
      <div className="certificate-frame mx-auto max-w-5xl overflow-hidden rounded-xl shadow-2xl shadow-slate-400/40">
        <Certificate name={name} line={line} kind={kind} />
      </div>
      <p className="no-print mx-auto mt-4 max-w-5xl text-center text-xs text-slate-500">
        To save as PDF: click Download, then choose &quot;Save as PDF&quot; as the printer. Turn on &quot;Background graphics&quot; if the colours are missing.
      </p>
    </div>
  );
}
