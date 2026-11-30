import type { Metadata } from "next";
import { NasheedNight } from "@/components/NasheedNight";
import { SiteChrome } from "@/components/SiteChrome";
import { NASHEED_NIGHT } from "@/data/event";

export const metadata: Metadata = {
  title: "Nasheed Night | Capital Youth Expo 2026",
  description: `${NASHEED_NIGHT.about} Register for your free place.`,
};

export default function NasheedNightPage() {
  return (
    <SiteChrome>
      <main id="main">
        <NasheedNight />
      </main>
    </SiteChrome>
  );
}
