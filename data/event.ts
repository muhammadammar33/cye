export const EVENT = {
  name: "Capital Youth Expo 2026",
  shortName: "CYE 2026",
  tagline: "ENGAGE | ENCOURAGE | EMPOWER",
  date: "2 December 2026",
  isoDate: "2026-12-02",
  /** Last day to register (Pakistan time). The home page counts down to it and hides the notice afterwards. */
  registrationDeadline: "2026-11-28",
  /**
   * The deadline before the extension. Until it has passed the home page still shows it; from the next day (12 am
   * Pakistan time) it announces the extension as a last call.
   */
  registrationDeadlineExtendedFrom: "2026-11-22",
  venue: "Pak-China Friendship Center",
  city: "Islamabad",
  organizers: ["SAFE", "Youth Insight (YI)"],
  poweredBy: "Youth Insight",
  director: "Hashir Ijaz Abbasi",
  website: "capitalyouthexpo.com",
  quote: "Together, We Empower the Next Generation.",
};

export const COMMUNITY = [
  { value: 105, suffix: "", label: "Fully committed core team members" },
  { value: 90, suffix: "", label: "Associate members driving operations, outreach & participant engagement" },
  { value: 3000, suffix: "+", label: "Volunteers mobilized across educational institutions throughout the Islamabad Region" },
];

export const AUDIENCE = [
  { value: "1 Million", label: "Students" },
  { value: "700+", label: "Institutions" },
  { value: "2.4 Million", label: "Target Population" },
];

export const VERTICALS = [
  { name: "TechNexus", subtitle: "Engineering & Technology",
    desc: "Where Pakistan's future engineers, developers, and innovators converge. TechNexus hosts cutting-edge project exhibitions, hackathons, and sessions on emerging technology that draw some of the sharpest technical minds in the country." },
  { name: "Spectrum", subtitle: "Social Sciences, Art, Design & Humanities",
    desc: "A platform for creative and critical thinkers. Spectrum explores the disciplines that shape culture, communication, and society through design showcases, debates, and dialogue with leading voices in the field." },
  { name: "VentureX", subtitle: "Finance & Business",
    desc: "Pakistan's next generation of entrepreneurs and business leaders take the stage. VentureX brings together startup pitches, business case competitions, and conversations about the economy, investment, and the future of enterprise." },
  { name: "BioNova", subtitle: "Biology, Agriculture & Medicine",
    desc: "Dedicated to the sciences that sustain life. BioNova engages students in biology, medicine, and agriculture through research exhibitions, expert sessions, and competitions that spotlight Pakistan's scientific community." },
  { name: "Talent Fiesta", subtitle: "School Competitions & Activities",
    desc: "The youngest voices on the CYE stage. Talent Fiesta showcases school-level talent through competitions, creative activities, and recognition ceremonies, building the pipeline of future CYE participants." },
];

export const ACTIVITIES = [
  "Competitions", "Sessions", "Workshops", "Panel Discussion",
  "Job Fair", "Career Counselling", "Project Exhibition", "Talk Show",
];

export const ACHIEVEMENTS = [
  { year: 2015, visitors: 5000 },
  { year: 2016, visitors: 8000 },
  { year: 2018, visitors: 10000 },
  { year: 2019, visitors: 15000 },
  { year: 2023, visitors: 20000 },
  { year: 2024, visitors: 22000 },
];

// `photo` is a file in public/guests/ (omit it to show initials).
export const GUESTS: { name: string; role: string; photo?: string }[] = [
  { name: "Hafiz Naeem ur Rehman", role: "Ameer Jamaat e Islami Pakistan", photo: "hafiz-naeem-ur-rehman" },
  { name: "Wasim Haider", role: "President SAFE", photo: "wasim-haider" },
  { name: "Ahsan Iqbal", role: "Federal Minister for Planning, Development & Special Initiatives", photo: "ahsan-iqbal" },
  { name: "Dr. Wasay Shakir", role: "Brain Health & Neurological Diseases, Agha Khan University", photo: "wasay-shakir" },
  { name: "Wajeeha Qamar", role: "Minister of State, Federal Education & Professional Training", photo: "wajeeha-qamar" },
  { name: "Dr. Mohsin Ansari", role: "Ex President Islamic Circle of North America", photo: "mohsin-ansari" },
  { name: "Saqib Azhar", role: "Co-Founder & CEO, Enablers", photo: "saqib-azhar" },
  { name: "Usman Asif", role: "Founder & CEO, Devsinc", photo: "usman-asif" },
  { name: "Hisham Sarwar", role: "CEO Innovista, Founder of BeingGuru", photo: "hisham-sarwar" },
  { name: "Irfan Malik", role: "Founder & CEO, Xeven Solutions", photo: "irfan-malik" },
  { name: "Nasrullah Randhawa", role: "Ex CTO, PTCL", photo: "nasrullah-randhawa" },
  { name: "Mushahid Hussain Syed", role: "Ex Senator", photo: "mushahid-hussain-syed" },
  { name: "Dr. Anees", role: "VC Riphah University", photo: "anees" },
  { name: "Dr. Niaz Ahmad Akhtar", role: "Chairman, Higher Education Commission", photo: "niaz-ahmad-akhtar" },
  { name: "Kanwal Cheema", role: "Founder & CEO, My Impact Meter", photo: "kanwal-cheema" },
  { name: "Farhan Malik", role: "Founder & CEO, Raftar", photo: "farhan-malik" },
  { name: "Talat Hussain", role: "Senior Journalist, Author & TV Anchor", photo: "talat-hussain" },
  { name: "Mansoor Ali Khan", role: "Journalist, TV Anchor & YouTuber", photo: "mansoor-ali-khan" },
  { name: "Dr. Hafeez ur Rehman", role: "President Alkhidmat Foundation Pakistan", photo: "hafeez-ur-rehman" },
  { name: "Dr. Javed Iqbal", role: "Renowned Surgeon", photo: "javed-iqbal" },
  { name: "Salman Asif Siddiqui", role: "Director ERDC", photo: "salman-asif-siddiqui" },
  { name: "Shoaib Akhtar", role: "Ex Cricketer", photo: "shoaib-akhtar" },
  { name: "Lt. (Retd.) Sohail Ashraf", role: "Chief Commissioner Islamabad", photo: "sohail-ashraf" },
  { name: "Amanullah Khan", role: "Co-Founder, EON Pakistan", photo: "amanullah-khan" },
];

// Order matches the team list supplied by CYE. The first two are shown as featured cards.
export const TEAM = [
  { name: "Hashir Ijaz Abbasi", role: "Director", photo: "hashir-ijaz-abbasi-team" },
  { name: "Siraj Ul Haq", role: "Event Head", photo: "siraj-ul-haq" },
  { name: "Ukasha Alam", role: "Incharge PR & Guests", photo: "ukasha-alam" },
  { name: "Junaid Rashid", role: "Head Finance", photo: "junaid-rashid" },
  { name: "Anas Hussiani", role: "Head Marketing", photo: "anas-hussaini" },
  { name: "Bilal Shehzad", role: "Incharge Stalls", photo: "bilal-shehzad" },
  { name: "Asadullah Mughal", role: "Head Ambassador", photo: "asadullah-mughal" },
  { name: "Asadullah Tahir", role: "Head Media & IT", photo: "asadullah-tahir" },
  { name: "Fuzail Faraz", role: "Incharge TechNexus", photo: "fuzail-faraz" },
  { name: "Sanaullah", role: "Incharge BioNova", photo: "sanaullah" },
  { name: "Ismail Saleem", role: "Incharge Talent Fiesta", photo: "ismail-saleem" },
];

export const ADVISORY_BOARD = [
  { name: "Wahaj Siraj", role: "CEO, Nayatel", photo: "wahaj-siraj",
    bio: "A leading technology entrepreneur and telecommunications professional, Wahaj Siraj brings extensive experience in technology, entrepreneurship, leadership, and youth development. He is the CEO and Co-Founder of Nayatel and has been a Patron-in-Chief of CYE's BizzTech 2024." },
  { name: "Prof. Dr. Mukhtar Ahmed", role: "Former Chairman, Higher Education Commission (HEC)", photo: "mukhtar-ahmed",
    bio: "An eminent educationist and academic leader with over three decades of experience in higher education, policy, research, and institutional development. He has served in senior leadership positions at HEC and has contributed extensively to higher education reforms and university-industry collaboration." },
  { name: "Prof. Dr. Muhammad Iqbal Khan", role: "Vice Chancellor, Shifa Tameer-e-Millat University", photo: "muhammad-iqbal-khan",
    bio: "An accomplished academic and healthcare professional with extensive experience in university leadership, medical education, research, and institutional development. He has held senior academic and administrative positions in Pakistan and the UK." },
  { name: "Tahir Chaudhary", role: "Chairman, Punjab Cash & Carry", photo: "tahir-chaudhary",
    bio: "A prominent business leader with extensive experience in retail, entrepreneurship, and business development. His leadership and entrepreneurial insight add valuable perspective to CYE's advisory board." },
];

export const VENUE = {
  name: "Pak-China Friendship Center",
  city: "Islamabad",
  // Direct /maps/embed URL: the older ?output=embed form 301-redirects with X-Frame-Options,
  // which some mobile browsers enforce and block (ERR_BLOCKED_BY_RESPONSE).
  mapEmbed: "https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1sPak-China+Friendship+Center+Islamabad!6i15",
  mapLink: "https://www.google.com/maps/search/?api=1&query=Pak-China+Friendship+Center+Islamabad",
  floors: [
    {
      name: "Ground Floor",
      image: "/venue/floor-plan-ground.webp",
      width: 1400,
      height: 1031,
      zones: [
        "Entrance with separate male and female registration desks",
        "Open areas on both sides of the entrance",
        "Stalls areas (east and west wings)",
        "Main Auditorium with left and right galleries",
        "Palestine & Kashmir Gallery",
        "Banquet Hall",
        "Ministry of IT area",
        "Building official area",
        "Male and female washrooms",
        "Stairs to the first floor",
      ],
    },
    {
      name: "First Floor",
      image: "/venue/floor-plan-first.webp",
      width: 1400,
      height: 1065,
      zones: [
        "Talent Fiesta Main Hall",
        "Talent Fiesta competition room",
        "Exhibition area for kids",
        "Three competition rooms (two conference rooms and one 144-seat room)",
        "Dedicated room for competitions",
        "Central open area with walking areas",
      ],
    },
  ],
};

export const SPONSORSHIP = [
  { tier: "Titanium", price: "PKR 1,000,000", highlight: true, benefits: [
    "Company logo with CYE", "Spacious booth", "Exclusive presentation time (10 min)",
    "Social media promotion & coverage", "Inclusion in pre-event campaign",
    "Educational institutions publicity", "Comprehensive venue branding" ] },
  { tier: "Gold", price: "PKR 700,000", highlight: false, benefits: [
    "Spacious booth", "Exclusive presentation time (10 min)", "Social media promotion & coverage",
    "Inclusion in pre-event campaign", "Comprehensive venue branding" ] },
  { tier: "Silver", price: "PKR 500,000", highlight: false, benefits: [
    "Spacious booth", "Exclusive presentation time (10 min)",
    "Social media promotion & coverage", "Comprehensive venue branding" ] },
  { tier: "Bronze", price: "PKR 250,000", highlight: false, benefits: [
    "Spacious booth", "Social media promotion & coverage", "Comprehensive venue branding" ] },
];

export const STALLS = [
  { tier: "Gold Stalls", price: "PKR 150,000", benefits: [
    "Prominent location", "Logo on all invitation cards given to dignitaries",
    "Exclusive presentation time (1 min)", "One social media post",
    "Logo on brochures distributed all over Islamabad" ] },
  { tier: "Silver Stalls", price: "PKR 100,000", benefits: [
    "Prime location", "One social media post",
    "Logo on brochures distributed all over Islamabad" ] },
];

// Default notification inboxes (editable in Admin → Settings). Hostinger allows 5 aliases on info@,
// so projects go to competitions@ and visitors/volunteers to the main inbox.
export const EMAILS = {
  info: "info@capitalyouthexpo.com",
  sponsors: "sponsors@capitalyouthexpo.com",
  ambassadors: "ambassadors@capitalyouthexpo.com",
  volunteers: "info@capitalyouthexpo.com",
  competitions: "competitions@capitalyouthexpo.com",
  projects: "competitions@capitalyouthexpo.com",
  startups: "startups@capitalyouthexpo.com",
  visitors: "info@capitalyouthexpo.com",
  talent: "info@capitalyouthexpo.com",
  lawyers: "info@capitalyouthexpo.com",
  medical: "info@capitalyouthexpo.com",
  membership: "info@capitalyouthexpo.com",
};

// Flip a flag to false to close that form and show a "registration closed" notice instead.
export const REGISTRATION_OPEN = {
  competitions: true,
  projects: true,
  startups: true,
  visitors: true,
  volunteers: true,
  ambassadors: false,
  talent: true,
  lawyers: true,
  medical: true,
  membership: true,
  nasheed: true,
  /** The six post-event volunteer attendance forms (/volunteer-attendance). */
  volunteer_attendance: true,
};

export type NavItem = {
  href: string;
  label: string;
  desc?: string;
};

export const REGISTER_LINKS: NavItem[] = [
  { href: "/competitions", label: "Competitions", desc: "Enter a competition solo or as a team" },
  { href: "/article-writing", label: "Article Writing", desc: "National Article Writing Competition 2026" },
  { href: "/projects", label: "Project Exhibition", desc: "Showcase your project at the expo" },
  { href: "/startups", label: "Startup Arena", desc: "Pitch your startup to investors" },
  { href: "/talent-tribute", label: "Talent Tribute", desc: "Honouring students with 80% or above" },
  { href: "/lawyers-conference", label: "Lawyers Conference", desc: "Panel discussion on Pakistan's constitutional future" },
  { href: "/medical-conference", label: "Medical Conference", desc: "Panel discussion for medical students and doctors" },
  { href: "/nasheed-night", label: "Nasheed Night", desc: "A soulful evening of nasheeds — open to all" },
  { href: "/visitors", label: "Visitor Pass", desc: "Register to attend the expo" },
  { href: "/membership", label: "Membership", desc: "Join Bazm-e-Paigham, Youth Insight or IJT Islamabad" },
  { href: "/ambassadors", label: "Campus Ambassadors", desc: "Find the CYE ambassadors at your campus" },
  { href: "/volunteers", label: "Volunteer", desc: "Join the team behind the expo" },
];

export const NAV_LINKS: (NavItem & { children?: NavItem[] })[] = [
  { href: "/#about", label: "About" },
  { href: "/#verticals", label: "Verticals" },
  { href: "/competitions", label: "Register", children: REGISTER_LINKS },
  { href: "/#guests", label: "Guests" },
  { href: "/#team", label: "Team" },
  { href: "/#venue", label: "Venue" },
  { href: "/#sponsorship", label: "Sponsorship" },
  { href: "/contact", label: "Contact" },
];

// Prizes (1st, 2nd, 3rd) follow the official CYE prize list (Nov 2026).
// Registration fees are the website's own (rule book fees are not used). Team sizes and rule books follow the official CYE competition rule books.
export const COMPETITIONS = [
  { name: "Robo War", vertical: "TechNexus", audience: "University", fee: "PKR 2,500", teamMin: 2, teamMax: 4, rulebook: "/rulebooks/01-robo-war.pdf", focalName: "Hamid Rasheed", focalPhone: "+92 314 8016630", prizes: ["PKR 50,000", "PKR 25,000", "PKR 15,000"] as [string, string, string],
    desc: "Build a combat robot and battle it out in the arena until one bot is left standing." },
  { name: "Line Following Robot", vertical: "TechNexus", audience: "University", fee: "PKR 2,500", teamMin: 1, teamMax: 4, rulebook: "/rulebooks/02-line-following-robot.pdf", focalName: "Ahmed Naeem", focalPhone: "+92 333 6204049", prizes: ["PKR 50,000", "PKR 25,000", "PKR 15,000"] as [string, string, string],
    desc: "Design an autonomous robot that tracks the line and races the course against the clock." },
  { name: "Drone Race", vertical: "TechNexus", audience: "University", fee: "PKR 2,500", teamMin: 1, teamMax: 4, rulebook: "/rulebooks/03-drone-race.pdf", focalName: "Shaece Tariq", focalPhone: "+92 327 6501503", prizes: ["PKR 50,000", "PKR 25,000", "PKR 15,000"] as [string, string, string],
    desc: "Pilot your drone through a timed obstacle course. Fastest clean run wins." },
  { name: "Hackathon", vertical: "TechNexus", audience: "University", fee: "PKR 2,000", teamMin: 1, teamMax: 5, rulebook: "/rulebooks/04-hackathon.pdf", focalName: "Ammar Cheema", focalPhone: "+92 326 7744260", prizes: ["PKR 50,000", "PKR 20,000", "PKR 15,000"] as [string, string, string],
    desc: "Build, ship, and pitch a working prototype in a high-energy coding sprint." },
  { name: "Cyber Security (Capture The Flag)", vertical: "TechNexus", audience: "University", fee: "PKR 2,000", teamMin: 2, teamMax: 4, rulebook: "/rulebooks/07-cyber-security-ctf.pdf", focalName: "Hashir Faheem", focalPhone: "+92 316 4728819", prizes: ["PKR 40,000", "PKR 20,000", "PKR 15,000"] as [string, string, string],
    desc: "Solve jeopardy-style security challenges in web exploitation, cryptography, forensics, reverse engineering and OSINT to capture the most flags." },
  { name: "Speed Programming", vertical: "TechNexus", audience: "University", fee: "PKR 1,500", teamMin: 1, teamMax: 2, rulebook: "/rulebooks/05-speed-programming.pdf", focalName: "Asjad Jaffari", focalPhone: "+92 319 7697754", prizes: ["PKR 30,000", "PKR 15,000", "PKR 10,000"] as [string, string, string],
    desc: "Solve algorithmic problems against the clock in an ICPC-style contest, solo or as a pair." },
  { name: "AI Challenge", vertical: "TechNexus", audience: "University", fee: "PKR 1,500", teamMin: 2, teamMax: 4, rulebook: "/rulebooks/06-ai-challenge.pdf", focalName: "Zoraiz Rayyan", focalPhone: "+92 312 7632448 / +92 312 7197511", prizes: ["PKR 30,000", "PKR 15,000", "PKR 10,000"] as [string, string, string],
    desc: "Train and tune a model on a real dataset and top the leaderboard." },
  { name: "Pitch Your Idea (SparkTank)", vertical: "VentureX", audience: "University", fee: "PKR 1,500", teamMin: 1, teamMax: 4, rulebook: "/rulebooks/08-pitch-your-idea-sparktank.pdf", focalName: "Danish Faheem", focalPhone: "+92 341 2224446", focalName2: "Raffae Rafique Malik", focalPhone2: "+92 313 5008558", prizes: ["PKR 30,000", "PKR 15,000", "PKR 10,000"] as [string, string, string],
    desc: "Pitch your startup idea to founders and investors in a timed, high-stakes round." },
  { name: "Graphic Design", vertical: "Spectrum", audience: "University", fee: "PKR 1,000", teamMin: 1, teamMax: 2, rulebook: "/rulebooks/10-graphic-design.pdf", focalName: "Ibrahim Tanvir", focalPhone: "+92 323 9072022", prizes: ["PKR 15,000", "PKR 8,000", "PKR 5,000"] as [string, string, string],
    desc: "Design to a live brief and present your visual work to leading creative voices." },
  { name: "Reel Competition", vertical: "Spectrum", audience: "University", fee: "PKR 1,000", teamMin: 1, teamMax: 3, rulebook: "/rulebooks/11-reel-competition.pdf", focalName: "Syed Hamza Ali", focalPhone: "+92 349 9181998", prizes: ["PKR 15,000", "PKR 8,000", "PKR 5,000"] as [string, string, string],
    desc: "Shoot and edit a short-form reel that tells a story and grabs attention." },
  { name: "Youth Parliament", vertical: "Spectrum", audience: "University", fee: "PKR 1,000", teamMin: 1, teamMax: 1, rulebook: "/rulebooks/13-youth-parliament.pdf", focalName: "Talha Iqbal", focalPhone: "+92 348 5703816", prizes: ["PKR 25,000", "PKR 15,000", "PKR 10,000"] as [string, string, string],
    desc: "Debate national issues in a parliamentary session modelled on the National Assembly." },
  { name: "Naat", vertical: "Literary", audience: "Schools & University", fee: "PKR 500", teamMin: 1, teamMax: 1, rulebook: "/rulebooks/16-naat.pdf", focalName: "Maaz Abbasi", focalPhone: "+92 318 9018213", prizes: ["PKR 15,000", "PKR 10,000", "PKR 5,000"] as [string, string, string],
    desc: "Recite a naat in honour of the Prophet (PBUH) before a panel of judges." },
  { name: "Qirat", vertical: "Literary", audience: "Schools & University", fee: "PKR 500", teamMin: 1, teamMax: 1, rulebook: "/rulebooks/17-qirat.pdf", focalName: "Nafeel Javaid", focalPhone: "+92 320 7892269", prizes: ["PKR 15,000", "PKR 10,000", "PKR 5,000"] as [string, string, string],
    desc: "Recite the Holy Quran with tajweed, judged on precision and melody." },
  { name: "Speech (English / Urdu)", vertical: "Literary", audience: "Schools & University", fee: "PKR 500", teamMin: 1, teamMax: 1, rulebook: "/rulebooks/18-speech-declamation.pdf", focalName: "Uzair Khalil", focalPhone: "+92 335 0526736", focalName2: "Abdullah Khan", focalPhone2: "+92 314 0501428", prizes: ["PKR 15,000", "PKR 10,000", "PKR 5,000"] as [string, string, string],
    desc: "A declamation contest: deliver a persuasive, prepared speech of up to 5 minutes in English or Urdu, with each language judged separately." },
  { name: "Arts", vertical: "Literary", audience: "Schools & University", fee: "PKR 500", teamMin: 1, teamMax: 1, rulebook: "/rulebooks/19-arts.pdf" as string | null, focalName: "Kaleem Ul Haq", focalPhone: "+92 344 0442365", prizes: ["PKR 10,000", "PKR 8,000", "PKR 5,000"] as [string, string, string],
    desc: "Create an original artwork on the spot around the expo theme." },
  // E-Gaming: one rule book for three games, entries on the spot on event day. Prizes and focal persons to be announced.
  { name: "E-Gaming: PUBG", vertical: "TechNexus", audience: "Schools & University", fee: "PKR 1,500", teamMin: 4, teamMax: 5, rulebook: "/rulebooks/20-e-gaming.pdf", focalName: null, focalPhone: null, onSpot: true, prizes: [] as string[],
    desc: "Squads of four (plus an optional substitute) battle it out on the official tournament setup, ranked on placement and kill points." },
  { name: "E-Gaming: Tekken", vertical: "TechNexus", audience: "Schools & University", fee: "PKR 1,000", teamMin: 1, teamMax: 1, rulebook: "/rulebooks/20-e-gaming.pdf", focalName: null, focalPhone: null, onSpot: true, prizes: [] as string[],
    desc: "Go head-to-head in a 1 v 1 Tekken knockout bracket, played on site on organizer-provided setups." },
  { name: "E-Gaming: FIFA", vertical: "TechNexus", audience: "Schools & University", fee: "PKR 1,000", teamMin: 1, teamMax: 1, rulebook: "/rulebooks/20-e-gaming.pdf", focalName: null, focalPhone: null, onSpot: true, prizes: [] as string[],
    desc: "Take on opponents in a 1 v 1 FIFA knockout bracket: the higher goal count at full time advances." },
];

// Source: https://prize.org.pk/national-article-writing-competition
export const ARTICLE_COMPETITION = {
  title: "National Article Writing Competition 2026",
  organizer: "Policy Research Initiative for Zakat-Based, Interest-Free Economy (PRIZE)",
  organizerShort: "PRIZE",
  source: "https://prize.org.pk/national-article-writing-competition",
  registerUrl: "https://prize.org.pk/national-article-writing-competition",
  submitUrl: "https://forms.gle/dExtBZyYuj2DZFZM9",
  overview: [
    "The National Article Writing Competition 2026 is a flagship youth initiative of PRIZE, designed to empower the next generation of thinkers, researchers, and leaders. This competition provides a platform for young minds to critically examine today's exploitative financial structures and present innovative, Islamic economic alternatives rooted in justice, equity, and sustainability.",
    "PRIZE envisions a future where zakat-based public finance and interest-free banking serve as pillars of a just and prosperous economy. Through this initiative, the nation's youth are invited to help shape economic thought that safeguards human dignity, eliminates financial crises, and establishes welfare for all.",
  ],
  themes: [
    "A Zakat-Based Fiscal System: Breaking the Trap of Poverty and Unemployment",
    "A Full-Reserve, Interest-Free Money System: Breaking the Trap of Debt and Inflation",
  ],
  eligibility: [
    "University students, researchers, and scholars from recognized colleges, universities, and Islamic institutions across Pakistan.",
    "Especially encouraged: students of Economics, Finance, Business Administration, Public Policy, Political Science, Islamic Studies, and Development Studies.",
    "Open to all disciplines: any student passionate about social justice and Islamic economic reform is welcome to contribute.",
  ],
  languages: ["English", "Urdu"],
  wordCount: "2,000 to 5,000 words",
  dates: [
    { label: "Competition launch", value: "01 September 2026" },
    { label: "Submission deadline", value: "30 December 2026" },
    { label: "Results announcement", value: "March 2027" },
    { label: "Prize distribution ceremonies", value: "June 2027" },
  ],
  closingEvents: [
    { city: "Karachi", venue: "University of Karachi" },
    { city: "Lahore", venue: "University of Management and Technology (UMT)" },
    { city: "Islamabad", venue: "Riphah International University" },
  ],
  prizes: [
    { place: "1st Prize", amount: "Rs. 100,000" },
    { place: "2nd Prize", amount: "Rs. 60,000" },
    { place: "3rd Prize", amount: "Rs. 40,000" },
  ],
  prizeExtras: "Each winner also receives a certificate, national recognition, and article publication.",
  benefits: [
    "National recognition",
    "Publication opportunities on PRIZE platforms",
    "Certificates of distinction",
    "Potential internships and collaborations with PRIZE",
  ],
  rules: [
    "Pre-registration is required before submitting an article.",
    "There is no registration fee.",
    "Word count: 2,000 to 5,000 words, in English or Urdu.",
    "Plagiarism: maximum 20% allowed.",
    "Content must be original; AI-generated submissions will not be accepted.",
    "Use proper citations where applicable.",
    "Submit only through the official submission link.",
  ],
};

export const GENDERS = ["Male", "Female"] as const;

/** Who can apply for Talent Tribute: Class 9 to BS. */
export const TALENT_LEVELS = [
  "Class 9", "Class 10 (Matric)", "Class 11 (1st Year)", "Class 12 (2nd Year)", "BS / Undergraduate",
];

export const EDUCATION_LEVELS = [
  "Grade 9", "Grade 10", "Grade 11 (Intermediate Part 1)", "Grade 12 (Intermediate Part 2)",
  "Undergraduate", "Graduate / Postgraduate", "Other",
];

// PLACEHOLDER: prize amounts are dummy values; replace with confirmed details.
export const PROJECT_PRIZES = {
  pool: "PKR 1,000,000",
  places: [
    { place: "1st Place", amount: "PKR 250,000" },
    { place: "2nd Place", amount: "PKR 150,000" },
    { place: "3rd Place", amount: "PKR 100,000" },
  ],
  extras: [
    { label: "Honorable mentions (4th–10th)", amount: "PKR 50,000 each" },
    { label: "Special awards: Best Design, Innovation, Social Impact, People's Choice", amount: "PKR 25,000 each" },
  ],
};

export const STARTUP_PERKS = [
  "Pitch to venture capitalists, angel investors, and seed funds",
  "Mentorship sessions with founders and industry leaders",
  "Exhibition space for shortlisted startups on expo day",
  "Visibility across CYE media and partner networks",
];

export const STARTUP_SECTORS = [
  "AgriTech", "EdTech", "FinTech", "HealthTech", "BioTech", "AI / Software",
  "E-commerce", "Climate / Energy", "Social Impact", "Other",
];

export const STARTUP_STAGES = ["Idea", "Prototype / MVP", "Early revenue", "Growth"];

export const VISITOR_PERKS = [
  "Access to all five vertical zones and exhibitions",
  "Sessions, workshops, and panel discussions",
  "Job fair and career counselling desks",
  "Watch live competitions and the talk show",
];

// PLACEHOLDER: phone numbers are dummy values; replace with confirmed contacts.
/** Focal persons outside the competition list (each competition's focal person is stored on the competition). */
export const FOCAL_PERSONS = {
  talentTribute: { title: "Incharge Talent Tribute", name: "Ahmad Yaseen", phone: "+92 332 2442925" },
  lawyersConference: { title: "Lawyers Conference", name: "Haris Abdul Rehman", phone: "+92 313 5237249" },
  projectExhibition: { title: "Project Exhibition", name: "Abdullah Asad", phone: "+92 321 5111080" },
  startupArena: { title: "Startup Arena", name: "Mozzam Kazmi", phone: "+92 305 5375994" },
  volunteers: { title: "Volunteers", name: "Jamil Akram", phone: "+92 344 8843560" },
  sponsorship: { title: "Sponsorship & stalls", name: "Syed Anas Hussaini", phone: "+92 307 9233656" },
  govtColleges: { title: "Government colleges", name: "Raja Yahya", phone: "+92 332 3791577" },
  medicalColleges: { title: "Medical colleges", name: "Gohar Ayub", phone: "+92 306 9152593" },
};

/**
 * Focal persons who still need event passes but are not shown on the website (Talent Fiesta was removed from
 * the site at the organizers' request). Only used for the name list in Admin > Passes.
 */
/** Project Exhibition prize money (1st, 2nd, 3rd), shown on /projects. */
export const PROJECT_EXHIBITION_PRIZES = ["PKR 30,000", "PKR 20,000", "PKR 10,000"] as const;

export const PASS_ONLY_FOCAL_PERSONS = [{ title: "Talent Fiesta", name: "Raja Dihyah", phone: "+92 331 5096645" }];

export const CONTACTS = [
  { label: "General queries", phones: ["+92 300 0000000"], email: "info@capitalyouthexpo.com" },
  { label: "Competitions & projects", phones: ["+92 300 0000001"], email: "competitions@capitalyouthexpo.com" },
  { label: "Sponsorship & stalls", phones: ["+92 300 0000002"], email: "sponsors@capitalyouthexpo.com" },
  { label: "Startups", phones: ["+92 300 0000003"], email: "startups@capitalyouthexpo.com" },
];

// PLACEHOLDER: point these at the official CYE accounts.
export const SOCIAL_LINKS = {
  instagram: "https://instagram.com",
  facebook: "https://facebook.com",
  linkedin: "https://linkedin.com",
  youtube: "https://youtube.com",
};

export const AMBASSADOR_PERKS = [
  "Official CYE Campus Ambassador certificate",
  "Letter of recommendation from CYE leadership",
  "Priority access to sessions and guest meet-ups",
  "Leadership experience running campus outreach",
  "Exclusive ambassador recognition and merch",
];

export const AMBASSADOR_DUTIES = [
  "Represent CYE 2026 at your institution",
  "Drive student, faculty, and stall registrations",
  "Coordinate campus activations and publicity",
  "Amplify the expo across student networks",
];

export const VOLUNTEER_ROLES = [
  { name: "Operations", desc: "Floor management, logistics, and run-of-show on expo day." },
  { name: "Outreach", desc: "Institution coordination and on-ground mobilization." },
  { name: "Hospitality", desc: "Guest reception, protocol, and help desks." },
  { name: "Media & Content", desc: "Coverage, photography coordination, and social posts." },
  { name: "Registration Desk", desc: "Check-in, badges, and attendee support." },
  { name: "Stage Management", desc: "Sessions, competitions, and speaker flow." },
];

/**
 * Teams for the post-event volunteer attendance forms (/volunteer-attendance/<slug>). `role` is the matching
 * "Preferred role" from the volunteer registration form, used to flag volunteers who worked in another team.
 */
export const VOLUNTEER_TEAMS = [
  { slug: "operations", name: "Volunteer Operation", role: "Operations" },
  { slug: "media", name: "Volunteer Media", role: "Media & Content" },
  { slug: "hospitality", name: "Volunteer Hospitality", role: "Hospitality" },
  { slug: "stage-management", name: "Volunteer Stage Management", role: "Stage Management" },
  { slug: "desk-management", name: "Volunteer Desk Management", role: "Registration Desk" },
  { slug: "outreach", name: "Volunteer Outreach", role: "Outreach" },
] as const;
export type VolunteerTeam = (typeof VOLUNTEER_TEAMS)[number];
export const volunteerTeam = (slug: string) => VOLUNTEER_TEAMS.find((t) => t.slug === slug);

/** Lawyers Conference: a free panel discussion at the expo. Registration confirms a seat; approved participants get a pass. */
export const LAWYERS_CONFERENCE = {
  topic: "Amend, Adapt or Abandon? Debating the Constitutional Future of Pakistan",
  /** The topic shown as a headline and a subtitle underneath. */
  headline: "Amend, Adapt or Abandon?",
  subtitle: "Debating the Constitutional Future of Pakistan",
  about:
    "A high-level panel of eminent jurists, senior advocates and legal minds debates whether Pakistan's constitutional framework is best served by amendment, adaptation or a fundamental rethink. The session explores constitutional continuity, institutional balance, democratic governance and the rule of law. Open to law students and young people from every field, it includes an interactive Q&A with the speakers.",
  format: "Panel Discussion",
  /** Session time on the event day (Pakistan time). */
  time: "2:00 pm to 3:00 pm",
  /** Auditorium seats; registration closes by itself once this many registrations are in (rejected ones don't count). */
  capacity: 150,
  guests: [
    { name: "Dr. Aziz ur Rehman", role: "Chairman, Intellectual Property Organisation of Pakistan (IPO)" },
    { name: "Justice (R) Mushir Alam", role: "Former Judge, Supreme Court of Pakistan" },
    { name: "Barrister Gohar", role: "MNA, Advocate Supreme Court" },
  ],
  statuses: ["Law student", "Lawyer", "Student / professional (other field)"] as const,
};

/**
 * Medical Conference: a free panel discussion at the expo, set up like the Lawyers Conference. Registration confirms
 * a seat; approved participants get a pass. Guests are added to `guests` once confirmed.
 */
export const MEDICAL_CONFERENCE = {
  topic: "When Every Second Counts: An Approach to Basic Life Support",
  /** The topic shown as a headline and a subtitle underneath. */
  headline: "When Every Second Counts",
  subtitle: "An Approach to Basic Life Support",
  about:
    "A 90-minute hands-on session for medical students on recognizing cardiac arrest, performing adult CPR, and using an automated external defibrillator (AED). All attendees receive a Certificate of Attendance.",
  format: "Hands-on Session",
  /** Session time on the event day (Pakistan time). */
  time: "1:30 pm",
  /** Shown on the page and the pass note. */
  organizer: "Capital Critical Care Skills Development Initiative",
  certificate: "All attendees receive a Certificate of Attendance.",
  /** Auditorium seats; registration closes by itself once this many registrations are in (rejected ones don't count). */
  capacity: 150,
  guests: [{ name: "Dr. Fazal Rabbi", role: "Consultant Intensivist & Head of the Department of Critical Care Medicine, Capital Hospital, Islamabad" }] as { name: string; role: string }[],
  statuses: ["Medical student", "Doctor / healthcare professional", "Student / professional (other field)"] as const,
};

export const NASHEED_NIGHT = {
  /** Flip to false to remove the Nasheed Night promotion (top bar + home banner) from the whole site. */
  promote: false,
  name: "Nasheed Night",
  /** Shown as a large headline and a subtitle underneath (edit these freely). */
  headline: "Nasheed Night",
  subtitle: "An Evening of Soulful Nasheeds",
  about:
    "A soulful evening of nasheeds at Capital Youth Expo 2026 — an uplifting, spiritual gathering open to everyone at the expo. Register to reserve your place; your Nasheed Night pass arrives by email.",
  /** Session time on the event day (Pakistan time). */
  time: "Evening",
  /** Short line shown on the banners. */
  tagline: "Free entry · open to all",
};

/**
 * Membership forms of the organizations behind the expo. /membership shows one card per organization; each opens
 * its own form at /membership/<slug>. The slugs are printed as QR codes, so keep them stable.
 */
export const MEMBERSHIP_ORGS = [
  {
    slug: "bazm-e-paigham",
    name: "Bazm-e-Paigham",
    audience: "For kids and school-going children",
    about: "Join Bazm-e-Paigham, the platform for school-going children to learn, create and grow with activities, events and friends.",
    /** Logo on the card and the form page; null until we have it (the card then shows just the name). */
    logo: "/brand/bazm-e-paigham.png" as string | null,
    /** Children apply with a parent or guardian's contact details. */
    kids: true,
  },
  {
    slug: "youth-insight",
    name: "Youth Insight",
    audience: "For young people, students and young professionals",
    about: "Join Youth Insight, the youth platform behind Capital Youth Expo, and take part in leadership, skills and community programmes.",
    logo: "/brand/youth-insight.png" as string | null,
    kids: false,
  },
  {
    slug: "islami-jamiat-talaba",
    name: "IJT Islamabad",
    audience: "For college and university students",
    about: "Join IJT Islamabad and be part of a student movement for learning, character building and service on campus.",
    logo: "/brand/ijt-islamabad.png" as string | null,
    kids: false,
  },
] as const;

export type MembershipOrg = (typeof MEMBERSHIP_ORGS)[number];
