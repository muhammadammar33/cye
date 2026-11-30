import { CalendarDays, MapPin, Moon, Sparkles } from "lucide-react";
import { EVENT, GENDERS, NASHEED_NIGHT } from "@/data/event";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ClosedNotice } from "@/components/ui/ClosedNotice";
import { Container } from "@/components/ui/Container";
import { FadeIn } from "@/components/ui/FadeIn";
import { InterestForm } from "@/components/ui/InterestForm";
import { getSettings } from "@/lib/content";
import { CONSENT_FIELDS } from "@/lib/consent";

export async function NasheedNight() {
  const { registration_open: open, inboxes } = await getSettings();
  return (
    <section className="bg-wash-mist pt-32 pb-20 sm:pt-36 sm:pb-24">
      <Container>
        <FadeIn>
          <Breadcrumbs current="Nasheed Night" />
          <div className="mx-auto max-w-5xl text-center">
            <p className="font-heading text-xs font-bold uppercase tracking-[0.28em] text-cye-orange">
              {NASHEED_NIGHT.tagline}
            </p>
            {/* Each line stays on one line: the size follows the width of this box (container query units). */}
            <h1 className="@container mt-3 font-heading font-black uppercase text-cye-blue">
              <span className="block whitespace-nowrap text-[min(4rem,6.2cqw)] leading-[1.1] tracking-tight">{NASHEED_NIGHT.headline}</span>
              <span className="mt-2 block whitespace-nowrap text-[min(2rem,3.4cqw)] leading-tight text-cye-orange">{NASHEED_NIGHT.subtitle}</span>
            </h1>
            <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-cye-ink/70 sm:text-lg">{NASHEED_NIGHT.about}</p>
            <p className="mt-3 text-sm font-semibold text-cye-blue">Free entry · registration confirms your place</p>
          </div>
        </FadeIn>
        <div className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <FadeIn className="space-y-6">
            <div className="rounded-3xl border border-cye-blue/10 bg-white p-6 shadow-card sm:p-7">
              <h3 className="flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-wider text-cye-blue">
                <Moon className="h-4 w-4 text-cye-orange" aria-hidden />
                About the evening
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-cye-ink/70">{NASHEED_NIGHT.about}</p>
            </div>
            <div className="space-y-2 rounded-3xl bg-white/70 p-6 text-sm font-medium text-cye-ink/75 sm:p-7">
              <p className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-cye-orange" aria-hidden />
                {EVENT.date} · {NASHEED_NIGHT.time}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-cye-orange" aria-hidden />
                {EVENT.venue}, {EVENT.city}
              </p>
              <p className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cye-orange" aria-hidden />
                Open to all expo attendees · free entry
              </p>
            </div>
          </FadeIn>
          <FadeIn delay={0.08} className="rounded-3xl border border-white/80 bg-white p-6 shadow-card sm:p-8">
            <h3 className="font-heading text-xl font-extrabold text-cye-blue">Register for Nasheed Night</h3>
            <p className="mt-1 text-sm text-cye-ink/65">Once your registration is confirmed, you receive your Nasheed Night pass by email. Bring it with your student card at the gate.</p>
            <div className="mt-6">
              {open.nasheed ? (
                <InterestForm
                  type="nasheed"
                  to={inboxes.info}
                  submitLabel="Register for Nasheed Night"
                  fields={[
                    { name: "name", label: "Full name", required: true, autoComplete: "name" },
                    { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
                    { name: "phone", label: "Phone", type: "tel", required: true, autoComplete: "tel" },
                    { name: "gender", label: "Gender", type: "select", required: true, options: [...GENDERS], placeholder: "Select gender" },
                    { name: "institution", label: "University / college / organization", required: true, autoComplete: "organization" },
                    { name: "city", label: "City", required: true, autoComplete: "address-level2" },
                    ...CONSENT_FIELDS,
                  ]}
                />
              ) : (
                <ClosedNotice what="Nasheed Night registration" email={inboxes.info} />
              )}
            </div>
          </FadeIn>
        </div>
      </Container>
    </section>
  );
}
