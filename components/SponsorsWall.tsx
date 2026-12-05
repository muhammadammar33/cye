import Image from "next/image";
import Link from "next/link";
import { PROUD_PARTNERS, SPONSOR_TIERS, type Sponsor } from "@/data/sponsors";
import { Container } from "@/components/ui/Container";
import { FadeIn } from "@/components/ui/FadeIn";
import { LogoMarquee } from "@/components/ui/LogoMarquee";
import { SectionHeading } from "@/components/ui/SectionHeading";

function LogoCard({ s, box }: { s: Sponsor; box: string }) {
  return (
    <div className={`flex ${box} shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-card`} title={s.name}>
      <Image src={s.logo} alt={s.name} width={240} height={120} sizes="220px" className="max-h-full w-auto object-contain" />
    </div>
  );
}

/** Confirmed sponsors and partners of CYE 2026, each tier (Gold / Silver / Bronze) and the partners as rows of logos scrolling sideways. */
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
      </Container>
      {/* Each tier is a row of logos scrolling sideways; rows alternate direction. Full width, edges fade out. */}
      <div className="mt-12 space-y-10">
        {SPONSOR_TIERS.map((group, gi) => {
          const gold = group.tier.startsWith("Gold");
          return (
            <FadeIn key={group.tier} delay={gi * 0.05}>
              <h3 className="text-center font-heading text-sm font-bold uppercase tracking-[0.2em] text-cye-orange">{group.tier}</h3>
              <div className="mt-5">
                <LogoMarquee
                  label={group.tier}
                  items={group.sponsors}
                  reverse={gi % 2 === 1}
                  speed={gold ? 3.6 : 3.2}
                  render={(s) => <LogoCard s={s} box={gold ? "h-28 w-52 sm:w-60" : "h-24 w-44 sm:w-52"} />}
                />
              </div>
            </FadeIn>
          );
        })}

        <FadeIn delay={0.15}>
          <h3 className="text-center font-heading text-sm font-bold uppercase tracking-[0.2em] text-cye-blue">Proud Partners</h3>
          <div className="mt-5 space-y-3">
            <LogoMarquee label="Proud Partners" items={PROUD_PARTNERS.slice(0, Math.ceil(PROUD_PARTNERS.length / 2))} speed={2.6} gap="0.75rem" render={(s) => <LogoCard s={s} box="h-20 w-40 sm:w-48" />} />
            <LogoMarquee label="Proud Partners, continued" items={PROUD_PARTNERS.slice(Math.ceil(PROUD_PARTNERS.length / 2))} speed={2.6} gap="0.75rem" reverse render={(s) => <LogoCard s={s} box="h-20 w-40 sm:w-48" />} />
          </div>
        </FadeIn>
      </div>
      <Container>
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
