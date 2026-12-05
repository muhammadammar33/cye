import Image from "next/image";
import { Poppins } from "next/font/google";
import { CERTIFICATE_KINDS, type CertificateKind } from "@/lib/certificateKinds";
import styles from "./Certificate.module.css";

// Light weights for "OF PARTICIPATION" and the body text (the site loads Poppins from 600 up).
const poppins = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700", "800", "900"], display: "swap" });

/** Name size steps down for long names so they stay on one line. */
function nameSize(name: string) {
  const n = name.length;
  if (n <= 18) return 5.2;
  if (n <= 26) return 4.4;
  if (n <= 34) return 3.6;
  return 3;
}

/**
 * The Capital Youth Expo 2026 certificate, drawn in HTML so each person's name is filled in. Landscape A4 (297 × 210),
 * sized by its container width (all sizes in cqw), so it scales on screen and prints at full quality.
 */
export function Certificate({ name, line, kind }: { name: string; line?: string | null; kind: CertificateKind }) {
  const k = CERTIFICATE_KINDS[kind];
  return (
    <div className={`${styles.wrap} ${poppins.className}`}>
      <div className={styles.sheet}>
        <svg className={styles.bg} viewBox="0 0 297 210" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="cert-side" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ef432c" />
              <stop offset="0.5" stopColor="#f4782a" />
              <stop offset="0.6" stopColor="#1b4694" />
              <stop offset="1" stopColor="#315fac" />
            </linearGradient>
          </defs>
          {/* Coloured edges that show behind the rounded white card at the top corners. */}
          <rect x="0" y="0" width="16" height="100" rx="6" fill="url(#cert-side)" />
          <rect x="281" y="0" width="16" height="100" rx="6" fill="url(#cert-side)" />
          <rect x="0" y="0" width="16" height="12" fill="#ef432c" />
          <rect x="281" y="0" width="16" height="12" fill="#ef432c" />
          <rect x="9" y="-20" width="279" height="250" rx="16" fill="#ffffff" />
          {/* Faint concentric frames in the middle. */}
          <g fill="none" stroke="#1b4694" strokeOpacity="0.045" strokeWidth="0.35">
            {Array.from({ length: 26 }, (_, i) => {
              const w = 40 + i * 9;
              const h = 20 + i * 6.4;
              return <rect key={i} x={148.5 - w / 2} y={112 - h / 2} width={w} height={h} rx={6 + i * 1.2} />;
            })}
          </g>
        </svg>

        <div className={styles.content}>
          <div className={styles.logo}>
            <Image src="/brand/cye-logo.png" alt="Capital Youth Expo" width={773} height={760} sizes="200px" priority />
            <p className={styles.tagline}>ENGAGE | ENCOURAGE | EMPOWER</p>
          </div>

          <svg className={styles.title} viewBox="0 0 640 100" role="img" aria-label="Certificate">
            <defs>
              <linearGradient id="cert-title" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ef432c" />
                <stop offset="0.7" stopColor="#f4782a" />
                <stop offset="1" stopColor="#f68b3a" />
              </linearGradient>
            </defs>
            <text x="320" y="86" textAnchor="middle" fontSize="112" fontWeight="900" textLength="632" lengthAdjust="spacingAndGlyphs" fill="url(#cert-title)">
              CERTIFICATE
            </text>
          </svg>
          <p className={styles.subtitle}>{k.subtitle}</p>

          <div className={styles.nameBlock}>
            <p className={styles.name} style={{ fontSize: `${nameSize(name)}cqw` }}>
              {name}
            </p>
            {line ? <p className={styles.line}>{line}</p> : null}
          </div>
          <div className={styles.rule} />

          <p className={styles.body}>
            {k.body} <strong className={styles.nowrap}>Capital Youth Expo.</strong>
          </p>
          <p className={styles.thanks}>{k.thanks}</p>

          <div className={styles.footer}>
            <div className={styles.sign}>
              <Image src="/certificate/signature.png" alt="" width={815} height={193} sizes="200px" />
              <span className={styles.signRule} />
              <span className={styles.signName}>Director CYE</span>
            </div>
            <div className={styles.place}>
              <span className={styles.bar} />
              <span className={styles.date}>
                <b>
                  2<sup>ND</sup> DEC
                </b>
                <span>2026</span>
              </span>
              <span className={styles.bar} />
              <span className={styles.venue}>
                <b>PAK CHINA</b>
                <span>FRIENDSHIP CENTER</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
