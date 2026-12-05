"use client";

import { Download } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-full bg-grad-orange px-5 py-2.5 font-heading text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-cye-orange/25 hover:brightness-110"
    >
      <Download className="h-4 w-4" aria-hidden />
      Download PDF
    </button>
  );
}
