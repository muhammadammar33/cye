"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Copies a block of text (e.g. a comma-separated email list) to the clipboard, with a count and a tick on success. */
export function CopyButton({ text, label = "Copy", empty }: { text: string; label?: string; empty?: string }) {
  const [done, setDone] = useState(false);
  const count = text ? text.split(/[\s,;]+/).filter(Boolean).length : 0;
  if (!count) return <span className="text-xs font-semibold text-slate-400">{empty ?? "None"}</span>;
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked — ignore */
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
    >
      {done ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {done ? "Copied!" : `${label} (${count})`}
    </button>
  );
}
