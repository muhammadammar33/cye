import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SiteChrome } from "@/components/SiteChrome";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { FadeIn } from "@/components/ui/FadeIn";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VOLUNTEER_TEAMS } from "@/data/event";

export const metadata: Metadata = {
  title: "Volunteer attendance | Capital Youth Expo 2026",
  description: "Volunteers of Capital Youth Expo 2026: confirm your attendance for your certificate.",
  robots: { index: false },
};

/** Links to the six volunteer team attendance forms. */
export default function VolunteerAttendancePage() {
  return (
    <SiteChrome>
      <main id="main">
        <section className="bg-wash-mist pt-32 pb-20 sm:pt-36 sm:pb-24">
          <Container>
            <FadeIn>
              <Breadcrumbs current="Volunteer attendance" />
              <SectionHeading
                eyebrow="Volunteer certificates"
                title="Volunteer attendance"
                description="Thank you for volunteering at Capital Youth Expo 2026. Choose the team you worked with and fill in its form to confirm your attendance for your certificate."
              />
            </FadeIn>
            <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {VOLUNTEER_TEAMS.map((team, index) => (
                <FadeIn key={team.slug} delay={index * 0.04}>
                  <Link
                    href={`/volunteer-attendance/${team.slug}`}
                    className="group flex h-full items-center justify-between gap-3 rounded-3xl border border-white/80 bg-white p-5 shadow-card transition hover:-translate-y-0.5 sm:p-6"
                  >
                    <span className="font-heading text-base font-extrabold text-cye-blue">{team.name}</span>
                    <ArrowRight className="h-5 w-5 shrink-0 text-cye-orange transition group-hover:translate-x-1" aria-hidden />
                  </Link>
                </FadeIn>
              ))}
            </div>
          </Container>
        </section>
      </main>
    </SiteChrome>
  );
}
