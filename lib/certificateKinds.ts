/** Certificate kinds: the subtitle under "CERTIFICATE" and the wording underneath the name. */
export const CERTIFICATE_KINDS = {
  participation: {
    label: "Participation",
    subtitle: "OF PARTICIPATION",
    body: "This certificate is proudly presented in recognition of your participation in",
    thanks: "Your enthusiasm and active involvement are sincerely appreciated.",
  },
  appreciation: {
    label: "Appreciation",
    subtitle: "OF APPRECIATION",
    body: "This certificate is proudly presented in appreciation of your dedication and valuable contribution to",
    thanks: "Your hard work and commitment helped make the expo a success.",
  },
  achievement: {
    label: "Achievement",
    subtitle: "OF ACHIEVEMENT",
    body: "This certificate is proudly presented in recognition of your outstanding achievement at",
    thanks: "Congratulations on your remarkable performance.",
  },
} as const;
export type CertificateKind = keyof typeof CERTIFICATE_KINDS;
export const CERTIFICATE_KIND_KEYS = Object.keys(CERTIFICATE_KINDS) as CertificateKind[];
export const isCertificateKind = (v: unknown): v is CertificateKind => typeof v === "string" && v in CERTIFICATE_KINDS;
