import { Moon } from "lucide-react";
import Link from "next/link";
import { NASHEED_NIGHT } from "@/data/event";

/**
 * Small floating Nasheed Night call-to-action pinned to the corner of the home page. It sits over the hero
 * without pushing anything down, so the rest of the hero content stays exactly as it was.
 */
export function NasheedFloating() {
  return (
    <Link
      href="/nasheed-night"
      aria-label={`Register for ${NASHEED_NIGHT.name}`}
      className="group fixed bottom-4 right-4 z-40 flex items-center gap-2.5 rounded-full bg-grad-blue py-2 pl-2 pr-4 text-white shadow-card ring-1 ring-white/20 transition hover:brightness-110 sm:bottom-6 sm:right-6"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
        <Moon className="h-4 w-4" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block font-heading text-xs font-extrabold uppercase tracking-wide">{NASHEED_NIGHT.name}</span>
        <span className="mt-0.5 hidden text-[11px] text-white/85 sm:block">{NASHEED_NIGHT.tagline} · Register</span>
      </span>
    </Link>
  );
}
