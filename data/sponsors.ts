/** Confirmed sponsors and partners of CYE 2026, grouped by tier. Logos live in /public/sponsors. */
export type Sponsor = { name: string; logo: string };

export const SPONSOR_TIERS: { tier: string; blurb: string; sponsors: Sponsor[] }[] = [
  {
    tier: "Gold Sponsors",
    blurb: "",
    sponsors: [
      { name: "Punjab Cash & Carry", logo: "/sponsors/pcc.jpg" },
      { name: "Shifa Tameer-e-Millat", logo: "/sponsors/shifa-tameer.png" },
      { name: "HHRD", logo: "/sponsors/hhrd.jpeg" },
      { name: "Razi Hospital", logo: "/sponsors/razi-hospital.png" },
      { name: "Tandoori", logo: "/sponsors/tandoori.png" },
      { name: "99 Technologies", logo: "/sponsors/99-technologies.png" },
    ],
  },
  {
    tier: "Silver Sponsors",
    blurb: "",
    sponsors: [
      { name: "Rosen", logo: "/sponsors/rosen.png" },
      { name: "Paragon", logo: "/sponsors/paragon.png" },
      { name: "Lahore Leads University", logo: "/sponsors/lahore-leads.jpg" },
      { name: "Alhamd Islamic University", logo: "/sponsors/alhamd-islamic.png" },
    ],
  },
  {
    tier: "Bronze Sponsors",
    blurb: "",
    sponsors: [
      { name: "AFAQ", logo: "/sponsors/afaq.png" },
      { name: "Reality 21 Consultants", logo: "/sponsors/reality-consultants.jpg" },
    ],
  },
];

export const PROUD_PARTNERS: Sponsor[] = [
  { name: "ICCI", logo: "/sponsors/icci.png" },
  { name: "Bahria University", logo: "/sponsors/bahria-university.png" },
  { name: "Riphah International University", logo: "/sponsors/riphah.png" },
  { name: "PIMA", logo: "/sponsors/pima.png" },
  { name: "PM Youth Programme", logo: "/sponsors/pmyp.png" },
  { name: "Pakistan Youth Assembly", logo: "/sponsors/pakistan-youth-assembly.jpeg" },
  { name: "FDE", logo: "/sponsors/fde.png" },
  { name: "Bano Qabil", logo: "/sponsors/bano-qabil.png" },
  { name: "Ghazali Schools", logo: "/sponsors/ghazali-schools.png" },
  { name: "Barani Institute of Sciences", logo: "/sponsors/barani-institute.png" },
  { name: "Dennings Institute", logo: "/sponsors/dennings-institute.png" },
  { name: "School of Advocacy & Research", logo: "/sponsors/school-of-advocacy.png" },
  { name: "Alkhidmat Islamabad", logo: "/sponsors/alkhidmat-isb.jpeg" },
  { name: "Muslim Youth", logo: "/sponsors/muslim-youth.png" },
  { name: "IEEE", logo: "/sponsors/ieee.jpg" },
  { name: "Nayatel", logo: "/sponsors/nayatel.png" },
  { name: "Ufone", logo: "/sponsors/ufone.png" },
  { name: "ETL", logo: "/sponsors/etl.png" },
  { name: "PITF", logo: "/sponsors/pitf.png" },
  { name: "Cheezious", logo: "/sponsors/cheezious.png" },
  { name: "OD Donuts", logo: "/sponsors/od-donuts.jpeg" },
  { name: "Reef Studio", logo: "/sponsors/reef-studio.png" },
  { name: "Explore AJK", logo: "/sponsors/explore-ajk.png" },
];
