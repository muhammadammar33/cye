/**
 * CYE 2026 winners, used for Certificates of Achievement (Admin > Certificates > Winners).
 * Each winner is matched to their registration by team name or by a person's name, inside the competition whose
 * name matches `competition`; every member of the matched team gets a certificate. `category` picks the Speech
 * language or the Arts category. `position: null` means the position still has to be confirmed (edit the line).
 * Project Exhibition winners are matched against project submissions instead of competitions.
 */
export type Winner = {
  /** Shown on the certificate and in the admin list. */
  competition: string;
  /** Finds the competition's registrations by name (the competition's name in Admin > Competitions). */
  match: RegExp;
  category?: string;
  position: 1 | 2 | 3 | null;
  team?: string;
  /** People named for this place, tried in order when the team name is not found. */
  names: string[];
  /** Narrows a common name to the right person, e.g. /wah/i for "Abdullah, University of Wah". */
  institution?: RegExp;
  /** Matched against project submissions (Project Exhibition) rather than competition registrations. */
  project?: boolean;
  /** The exact people who get this place's certificate, overriding the matched team's member list. */
  people?: { name: string; email: string }[];
};

const w = (competition: string, match: RegExp, position: Winner["position"], names: string[], extra: Partial<Winner> = {}): Winner => ({ competition, match, position, names, ...extra });

const NAAT = /^naat/i;
const QIRAT = /^qirat|qira'?at/i;
const SPEECH = /speech|declamation/i;
const PITCH = /pitch your idea|sparktank/i;
const CTF = /capture the flag|ctf|cyber security/i;
const HACKATHON = /^hackathon/i;
const LFR = /line follow/i;
const ROBOWAR = /robo ?war/i;
const AI = /^ai challenge/i;
const SPEED = /speed programming/i;
const GRAPHIC = /graphic design/i;
const ARTS = /^arts?$/i;
const PARLIAMENT = /youth parliament/i;

export const WINNERS: Winner[] = [
  w("Naat", NAAT, 1, ["Abdullah Shah"]),
  w("Naat", NAAT, 2, ["Ume Rumman"]),
  w("Naat", NAAT, 3, ["Afifa Naveed"]),

  w("Qirat", QIRAT, 1, ["Abdul Mutaal Mir"]),
  w("Qirat", QIRAT, 2, ["Khadija Amir"]),
  w("Qirat", QIRAT, 3, ["Raja Rehan Haider"]),

  w("Urdu Speech", SPEECH, 1, ["Syed Najjaf Abbas"], { category: "Urdu" }),
  w("Urdu Speech", SPEECH, 2, ["Samreena Noor"], { category: "Urdu" }),
  w("Urdu Speech", SPEECH, 3, ["Raja Rehan Haider"], { category: "Urdu" }),

  w("English Speech", SPEECH, 1, ["Mahween"], { category: "English" }),
  w("English Speech", SPEECH, 2, ["Anushy Khan"], { category: "English" }),
  w("English Speech", SPEECH, 3, ["Umair Ahmad"], { category: "English" }),

  w("Robo War", ROBOWAR, 1, [], { team: "VRAID" }),

  w("Line Following Robot", LFR, 1, ["Muhammad Ali Imran"], { team: "Autobots" }),
  w("Line Following Robot", LFR, 2, ["Fahad Shah", "Mahad Amjad"]),
  w("Line Following Robot", LFR, 3, ["Hamza Ehsan", "Zeeshan Akbar"], { team: "Thunder" }),

  w("Hackathon", HACKATHON, 1, ["Mohid Fida"], { team: "Initial Commit" }),
  w("Hackathon", HACKATHON, 2, ["Muhammad Dawood Ali Khan"], { team: "OMNIX" }),
  w("Hackathon", HACKATHON, 3, ["Wania Rahman", "Wania Rehman"], { team: "404 NOT FOUND" }),

  w("Capture The Flag", CTF, 1, ["Syed Zurriat Hussain Rizvi"]),
  w("Capture The Flag", CTF, 2, ["Samran Ahmad"]),
  w("Capture The Flag", CTF, 3, ["Muhammad Tallat"]),

  w("AI Challenge", AI, 1, ["Muhammad Qasim", "Muhammad Abdul Moiz", "Muhammad Ahmed", "Sabeena Karam"], {
    team: "Sinister",
    people: [
      { name: "Muhammad Qasim", email: "mohammadqasim962@gmail.com" },
      { name: "Muhammad Abdul Moiz", email: "a.moiz3gr8@gmail.com" },
      { name: "Muhammad Ahmed", email: "ahmedsindhu6715@gmail.com" },
      { name: "Sabeena Karam", email: "sabeenakaram569@gmail.com" },
    ],
  }),
  w("AI Challenge", AI, 2, ["Obaid Ur Rehman"]),
  w("AI Challenge", AI, 3, ["Hassan Ali Waqar"]),

  w("Speed Programming", SPEED, 1, ["Abdullah Noor", "Maaz Tahir"], { team: "2 Power N" }),
  w("Speed Programming", SPEED, 2, ["Hassaan Amin", "Saagar Mehmood"], { team: "hexshu" }),
  w("Speed Programming", SPEED, 3, ["Hassan Rizwan", "Haris Zahid"], { team: "Exodus" }),

  w("Pitch Your Idea", PITCH, 1, ["Mian Saad Karim"]),
  w("Pitch Your Idea", PITCH, 2, ["Abdul Raffay Qureshi"]),
  w("Pitch Your Idea", PITCH, 3, ["Hammad Moin"]),

  w("Graphic Design", GRAPHIC, 1, ["Fareha Ghafoor"]),
  w("Graphic Design", GRAPHIC, 2, ["Amna Qaiser"]),
  w("Graphic Design", GRAPHIC, 3, ["Aiman Daud"]),

  w("Painting", ARTS, 1, ["Abdullah"], { category: "Painting", institution: /wah/i }),
  w("Painting", ARTS, 2, ["Emaan Fatima", "Eman Fatima"], { category: "Painting" }),
  w("Painting", ARTS, 3, ["Zahraa Khan", "Zahra Khan"], { category: "Painting" }),
  w("Urdu Calligraphy", ARTS, 1, ["Sakina"], { category: "Urdu Calligraphy" }),
  w("Urdu Calligraphy", ARTS, 2, ["Hayan"], { category: "Urdu Calligraphy" }),
  w("Urdu Calligraphy", ARTS, 3, ["Saman Zafar"], { category: "Urdu Calligraphy" }),
  w("Urdu Calligraphy", ARTS, 3, ["Sheikh Mudassir Ahmad", "Mudassir Ahmad"], { category: "Urdu Calligraphy" }),

  w("Youth Parliament", PARLIAMENT, 1, ["Khushbakhat Fatima", "Khush Bakht Fatima"]),
  w("Youth Parliament", PARLIAMENT, 2, ["Muhammad Suleman Javed", "Suleman Javed", "Sulaiman Javed"], { institution: /quaid|qau/i }),
  w("Youth Parliament", PARLIAMENT, 3, ["Afera Zainab", "Afeera Zainab"]),

  w("Project Exhibition", /./, 1, ["Areeba Shahzad"], { team: "Probiotic", project: true }),
  w("Project Exhibition", /./, 2, ["Mohib Ahmed Malik"], { team: "Autovendi", project: true }),
  w("Project Exhibition", /./, 3, ["Muhammad Saim", "M Saim"], { team: "Adminova", project: true }),
];

export const ordinal = (n: number) => (n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);
export const winnerSlug = (competition: string) => competition.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
