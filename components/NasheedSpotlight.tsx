import { CalendarDays, MapPin, Moon, Ticket } from "lucide-react";
import { EVENT, NASHEED_NIGHT } from "@/data/event";
import { ArcDecoration } from "@/components/ui/ArcDecoration";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { FadeIn } from "@/components/ui/FadeIn";

/**
 * Home page hero banner for Nasheed Night. Placed as the first section so it is the first thing visitors
 * see (the campaign ad links here). Extra top padding clears the fixed navbar + announcement strip.
 */
export function NasheedSpotlight() {
  return (
    <section className="relative overflow-hidden bg-grad-blue pt-32 pb-20 text-white sm:pt-36 sm:pb-24">
      <ArcDecoration corner="top-right" size={420} className="translate-x-[30%] -translate-y-[25%] opacity-30" />
      <ArcDecoration corner="bottom-left" size={320} className="-translate-x-[25%] translate-y-[30%] opacity-20" />
      <Container className="relative z-10">
        <div className="grid items-center gap-10 lg:grid-cols-[1.25fr_0.75fr]">
          <FadeIn>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 font-heading text-xs font-bold uppercase tracking-[0.28em] text-white/90 backdrop-blur-sm">
              <Moon className="h-3.5 w-3.5" aria-hidden />
              Now open · {NASHEED_NIGHT.tagline}
            </p>
            {/* Each line stays on one line: the size follows the column width (container query units). */}
            <h1 className="@container mt-4 font-heading font-black uppercase">
              <span className="block whitespace-nowrap text-[min(4.5rem,8cqw)] leading-[1.05] tracking-tight">{NASHEED_NIGHT.headline}</span>
              <span className="mt-2 block whitespace-nowrap text-[min(2rem,4cqw)] leading-tight text-cye-orange">{NASHEED_NIGHT.subtitle}</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">{NASHEED_NIGHT.about}</p>
          </FadeIn>
          <FadeIn delay={0.08} className="rounded-3xl bg-white p-6 text-cye-ink shadow-card sm:p-8">
            <p className="flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-wider text-cye-orange">
              <Ticket className="h-4 w-4" aria-hidden />
              {NASHEED_NIGHT.tagline}
            </p>
            <div className="mt-4 space-y-2 text-sm font-medium text-cye-ink/75">
              <p className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-cye-orange" aria-hidden />
                {EVENT.date} · {NASHEED_NIGHT.time}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-cye-orange" aria-hidden />
                {EVENT.venue}, {EVENT.city}
              </p>
            </div>
            <p className="mt-4 text-sm text-cye-ink/65">Register to reserve your place. Your Nasheed Night pass arrives by email.</p>
            <Button href="/nasheed-night" className="mt-6 w-full">
              Register for Nasheed Night
            </Button>
          </FadeIn>
        </div>
      </Container>
    </section>
  );
}
