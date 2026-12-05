import Image from "next/image";
import Link from "next/link";
import { PROUD_PARTNERS, SPONSOR_TIERS, type Sponsor } from "@/data/sponsors";
import { Container } from "@/components/ui/Container";
import { FadeIn } from "@/components/ui/FadeIn";
import { SectionHeading } from "@/components/ui/SectionHeading";

function LogoCard({ s, box }: { s: Sponsor; box: string }) {
  return (
    <div className={`flex ${box} items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-card`} title={s.name}>
      <Image src={s.logo} alt={s.name} width={240} height={120} sizes="200px" className="max-h-full w-auto object-contain" />
    </div>
  );
}

/** Confirmed sponsors and partners of CYE 2026, grouped by tier (Gold / Silver / Bronze) with a partners wall. */
export function SponsorsWall() {
  return (
    <section id="sponsors" className="bg-wash-mist py-20 sm:py-24">
      <Container>
        <FadeIn>
          <SectionHeading
            eyebrow="Our Supporters"
            title="Sponsors & Partners"
            description="Capital Youth Expo 2026 is made possible by the generous support of our sponsors and the collaboration of leading institutions and organizations."
          />
        </FadeIn>

        <div className="mt-12 space-y-10">
          {SPONSOR_TIERS.map((group, gi) => (
            <FadeIn key={group.tier} delay={gi * 0.05}>
              <h3 className="text-center font-heading text-sm font-bold uppercase tracking-[0.2em] text-cye-orange">{group.tier}</h3>
              <div
                className={`mx-auto mt-5 grid gap-4 ${
                  group.tier.startsWith("Gold")
                    ? "max-w-5xl grid-cols-2 sm:grid-cols-3"
                    : "max-w-3xl grid-cols-2 sm:grid-cols-4"
                }`}
              >
                {group.sponsors.map((s) => (
                  <LogoCard key={s.name} s={s} box={group.tier.startsWith("Gold") ? "h-28" : "h-24"} />
                ))}
              </div>
            </FadeIn>
          ))}

          <FadeIn delay={0.15}>
            <h3 className="text-center font-heading text-sm font-bold uppercase tracking-[0.2em] text-cye-blue">Proud Partners</h3>
            <div className="mx-auto mt-5 grid max-w-6xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {PROUD_PARTNERS.map((s) => (
                <LogoCard key={s.name} s={s} box="h-20" />
              ))}
            </div>
          </FadeIn>
        </div>

        <FadeIn delay={0.2}>
          <p className="mt-12 text-center text-sm text-cye-ink/60">
            Interested in partnering with CYE 2026?{" "}
            <Link href="/#sponsorship" className="font-semibold text-cye-blue hover:text-cye-orange">
              Explore sponsorship &amp; stalls
            </Link>
            .
          </p>
        </FadeIn>
      </Container>
    </section>
  );
}
