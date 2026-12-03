import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteChrome } from "@/components/SiteChrome";
import { VolunteerAttendanceForm } from "@/components/VolunteerAttendanceForm";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ClosedNotice } from "@/components/ui/ClosedNotice";
import { Container } from "@/components/ui/Container";
import { FadeIn } from "@/components/ui/FadeIn";
import { FOCAL_PERSONS, VOLUNTEER_TEAMS, volunteerTeam } from "@/data/event";
import { FocalPerson } from "@/components/ui/FocalPerson";
import { getSettings } from "@/lib/content";

export function generateStaticParams() {
  return VOLUNTEER_TEAMS.map((t) => ({ team: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ team: string }> }): Promise<Metadata> {
  const team = volunteerTeam((await params).team);
  return team ? { title: `${team.name} attendance | Capital Youth Expo 2026`, robots: { index: false } } : {};
}

/** One volunteer team's attendance form, for certificates. */
export default async function VolunteerAttendanceTeamPage({ params }: { params: Promise<{ team: string }> }) {
  const team = volunteerTeam((await params).team);
  if (!team) notFound();
  const { registration_open: open, inboxes } = await getSettings();
  return (
    <SiteChrome>
      <main id="main">
        <section className="bg-wash-mist pt-32 pb-20 sm:pt-36 sm:pb-24">
          <Container>
            <FadeIn className="mx-auto max-w-2xl text-center">
              <Breadcrumbs current={`${team.name} attendance`} />
              <p className="font-heading text-xs font-bold uppercase tracking-[0.28em] text-cye-orange">Volunteer attendance</p>
              <h1 className="mt-3 font-heading text-4xl font-black text-cye-blue sm:text-5xl">{team.name}</h1>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-cye-ink/65">
                Thank you for volunteering at Capital Youth Expo 2026. Fill in this form to confirm your attendance so we can issue your certificate.
              </p>
            </FadeIn>
            <FadeIn delay={0.08} className="mx-auto mt-10 max-w-2xl rounded-3xl border border-white/80 bg-white p-6 shadow-card sm:p-8">
              <h2 className="font-heading text-xl font-extrabold text-cye-blue">Your details</h2>
              <FocalPerson className="mt-4" title="Focal person, Volunteers" name={FOCAL_PERSONS.volunteers.name} phone={FOCAL_PERSONS.volunteers.phone} />
              <div className="mt-6">
                {open.volunteer_attendance ? (
                  <VolunteerAttendanceForm key={team.slug} team={team.slug} teamName={team.name} to={inboxes.volunteers} />
                ) : (
                  <ClosedNotice what="The volunteer attendance form" email={inboxes.volunteers} />
                )}
              </div>
            </FadeIn>
            <p className="mt-8 text-center">
              <Link href="/volunteer-attendance" className="inline-flex items-center gap-1.5 text-sm font-semibold text-cye-blue hover:text-cye-orange">
                <ArrowLeft className="h-4 w-4" aria-hidden />
                All volunteer teams
              </Link>
            </p>
          </Container>
        </section>
      </main>
    </SiteChrome>
  );
}
