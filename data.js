/* ============================================================
   data.js — countries, factions, personalities, geopolitics
   ISO codes match Natural Earth / geo-countries (ISO_A3).
   All numbers are *relative* (0-100) for sim purposes.
   ============================================================ */

const COUNTRIES = {
  USA: {
    name: "United States", flag: "🇺🇸", iso2: "US",
    leader: "U.S. President", doctrine: "Forward-deployed superpower; NATO anchor; air-naval supremacy",
    capital: "Washington, D.C.", coords: [38.9, -77.0], color: "#3b6cb0",
    blocs: ["NATO", "FIVE_EYES"], gdp: 100,
    military: { ground: 78, air: 100, naval: 100, missiles: 90 }, nukes: 5500,
    delivery: ["icbm", "slbm", "air"], reach: 22000,
    personality: { aggression: 0.45, nuclear: 0.10, risk: 0.4, expansion: 0.3, loyalty: 0.85, paranoia: 0.55, vengeance: 0.6 },
    voice: "measured"
  },
  RUS: {
    name: "Russia", flag: "🇷🇺", iso2: "RU",
    leader: "The Kremlin", doctrine: "Escalate to de-escalate; nuclear-first if cornered; sphere of influence",
    capital: "Moscow", coords: [55.75, 37.62], color: "#8e3a3a",
    blocs: ["CSTO"], gdp: 28,
    military: { ground: 85, air: 70, naval: 60, missiles: 88 }, nukes: 5500,
    delivery: ["icbm", "slbm", "air"], reach: 22000,
    personality: { aggression: 0.85, nuclear: 0.55, risk: 0.8, expansion: 0.85, loyalty: 0.4, paranoia: 0.85, vengeance: 0.85 },
    voice: "menacing"
  },
  CHN: {
    name: "China", flag: "🇨🇳", iso2: "CN",
    leader: "Beijing", doctrine: "Strategic patience; economic leverage; Taiwan reunification non-negotiable",
    capital: "Beijing", coords: [39.9, 116.4], color: "#c44747",
    blocs: ["BRICS"], gdp: 75,
    military: { ground: 90, air: 78, naval: 80, missiles: 75 }, nukes: 500,
    delivery: ["icbm", "slbm"], reach: 18000,
    personality: { aggression: 0.6, nuclear: 0.2, risk: 0.55, expansion: 0.7, loyalty: 0.5, paranoia: 0.7, vengeance: 0.5 },
    voice: "authoritative"
  },
  IND: {
    name: "India", flag: "🇮🇳", iso2: "IN",
    leader: "New Delhi", doctrine: "No-first-use; non-aligned; strategic autonomy",
    capital: "New Delhi", coords: [28.6, 77.2], color: "#d97338",
    blocs: ["BRICS", "QUAD"], gdp: 38,
    military: { ground: 82, air: 65, naval: 55, missiles: 60 }, nukes: 170,
    delivery: ["missile", "air"], reach: 8000,
    personality: { aggression: 0.55, nuclear: 0.15, risk: 0.45, expansion: 0.4, loyalty: 0.5, paranoia: 0.7, vengeance: 0.7 },
    voice: "stern"
  },
  PAK: {
    name: "Pakistan", flag: "🇵🇰", iso2: "PK",
    leader: "Rawalpindi GHQ", doctrine: "Full-spectrum deterrence; tactical-nuke first-use against India",
    capital: "Islamabad", coords: [33.7, 73.05], color: "#4d8e3c",
    blocs: ["CHN_AXIS"], gdp: 12,
    military: { ground: 60, air: 50, naval: 30, missiles: 55 }, nukes: 170,
    delivery: ["missile", "air"], reach: 4500,
    personality: { aggression: 0.65, nuclear: 0.55, risk: 0.7, expansion: 0.3, loyalty: 0.55, paranoia: 0.85, vengeance: 0.75 },
    voice: "defiant"
  },
  PRK: {
    name: "North Korea", flag: "🇰🇵", iso2: "KP",
    leader: "Pyongyang Supreme Command", doctrine: "Existence through escalation; sea of fire",
    capital: "Pyongyang", coords: [39.02, 125.75], color: "#7a2828",
    blocs: ["CSTO_LEAN"], gdp: 4,
    military: { ground: 55, air: 25, naval: 22, missiles: 50 }, nukes: 50,
    delivery: ["missile"], reach: 13000,
    personality: { aggression: 0.95, nuclear: 0.8, risk: 0.95, expansion: 0.4, loyalty: 0.15, paranoia: 0.9, vengeance: 0.9 },
    voice: "bombastic"
  },
  KOR: {
    name: "South Korea", flag: "🇰🇷", iso2: "KR",
    leader: "Seoul Blue House", doctrine: "Combined defense with U.S.; massive precision-strike doctrine",
    capital: "Seoul", coords: [37.57, 126.98], color: "#5070a8",
    blocs: ["US_ALLIES"], gdp: 32,
    military: { ground: 70, air: 65, naval: 55, missiles: 62 }, nukes: 0,
    delivery: ["missile", "air"], reach: 3000,
    personality: { aggression: 0.4, nuclear: 0.05, risk: 0.35, expansion: 0.1, loyalty: 0.85, paranoia: 0.7, vengeance: 0.5 },
    voice: "measured"
  },
  JPN: {
    name: "Japan", flag: "🇯🇵", iso2: "JP",
    leader: "Tokyo Cabinet", doctrine: "Pacifist constitution; rapid rearmament under threat",
    capital: "Tokyo", coords: [35.68, 139.69], color: "#9c3a72",
    blocs: ["US_ALLIES", "QUAD"], gdp: 45,
    military: { ground: 55, air: 70, naval: 75, missiles: 35 }, nukes: 0,
    delivery: [], reach: 5000,
    personality: { aggression: 0.3, nuclear: 0.05, risk: 0.3, expansion: 0.1, loyalty: 0.9, paranoia: 0.65, vengeance: 0.45 },
    voice: "diplomatic"
  },
  IRN: {
    name: "Iran", flag: "🇮🇷", iso2: "IR",
    leader: "Supreme Leader's office", doctrine: "Forward defense via proxies; nuclear ambiguity",
    capital: "Tehran", coords: [35.69, 51.39], color: "#3e7a55",
    blocs: ["AXIS_OF_RES"], gdp: 14,
    military: { ground: 55, air: 30, naval: 32, missiles: 65 }, nukes: 0,
    delivery: ["missile"], reach: 3500,
    personality: { aggression: 0.7, nuclear: 0.4, risk: 0.7, expansion: 0.5, loyalty: 0.5, paranoia: 0.85, vengeance: 0.85 },
    voice: "ideological"
  },
  ISR: {
    name: "Israel", flag: "🇮🇱", iso2: "IL",
    leader: "Jerusalem Cabinet", doctrine: "Begin Doctrine — preempt nuclear threats; Samson Option last resort",
    capital: "Jerusalem", coords: [31.78, 35.22], color: "#3a8aa8",
    blocs: ["US_ALLIES"], gdp: 18,
    military: { ground: 55, air: 75, naval: 35, missiles: 60 }, nukes: 90,
    delivery: ["missile", "air"], reach: 4000,
    personality: { aggression: 0.85, nuclear: 0.45, risk: 0.75, expansion: 0.35, loyalty: 0.65, paranoia: 0.92, vengeance: 0.85 },
    voice: "blunt"
  },
  SAU: {
    name: "Saudi Arabia", flag: "🇸🇦", iso2: "SA",
    leader: "Riyadh Royal Court", doctrine: "Petrodollar leverage; coalition warfare",
    capital: "Riyadh", coords: [24.71, 46.67], color: "#608c4a",
    blocs: ["GULF"], gdp: 22,
    military: { ground: 40, air: 60, naval: 35, missiles: 30 }, nukes: 0,
    delivery: ["missile"], reach: 2500,
    personality: { aggression: 0.5, nuclear: 0.1, risk: 0.4, expansion: 0.4, loyalty: 0.6, paranoia: 0.7, vengeance: 0.55 },
    voice: "regal"
  },
  TUR: {
    name: "Türkiye", flag: "🇹🇷", iso2: "TR",
    leader: "Ankara", doctrine: "Neo-Ottoman pivot; NATO member with ambivalent loyalties",
    capital: "Ankara", coords: [39.93, 32.86], color: "#bd5b3b",
    blocs: ["NATO"], gdp: 18,
    military: { ground: 65, air: 55, naval: 50, missiles: 35 }, nukes: 0,
    delivery: ["missile"], reach: 3500,
    personality: { aggression: 0.65, nuclear: 0.2, risk: 0.6, expansion: 0.6, loyalty: 0.35, paranoia: 0.7, vengeance: 0.65 },
    voice: "assertive"
  },
  GBR: {
    name: "United Kingdom", flag: "🇬🇧", iso2: "GB",
    leader: "Whitehall", doctrine: "Continuous-at-sea deterrent; US partner; expeditionary",
    capital: "London", coords: [51.5, -0.13], color: "#3d6db0",
    blocs: ["NATO", "FIVE_EYES"], gdp: 30,
    military: { ground: 45, air: 60, naval: 65, missiles: 50 }, nukes: 225,
    delivery: ["slbm"], reach: 12000,
    personality: { aggression: 0.5, nuclear: 0.15, risk: 0.45, expansion: 0.25, loyalty: 0.85, paranoia: 0.55, vengeance: 0.55 },
    voice: "measured"
  },
  FRA: {
    name: "France", flag: "🇫🇷", iso2: "FR",
    leader: "Élysée Palace", doctrine: "Force de frappe — independent nuclear deterrent",
    capital: "Paris", coords: [48.86, 2.35], color: "#3d6db0",
    blocs: ["NATO", "EU"], gdp: 32,
    military: { ground: 50, air: 65, naval: 60, missiles: 55 }, nukes: 290,
    delivery: ["slbm", "air"], reach: 12000,
    personality: { aggression: 0.5, nuclear: 0.18, risk: 0.5, expansion: 0.3, loyalty: 0.7, paranoia: 0.55, vengeance: 0.6 },
    voice: "diplomatic"
  },
  DEU: {
    name: "Germany", flag: "🇩🇪", iso2: "DE",
    leader: "Berlin Chancellery", doctrine: "Reluctant rearmament; EU industrial heart",
    capital: "Berlin", coords: [52.52, 13.4], color: "#3d6db0",
    blocs: ["NATO", "EU"], gdp: 36,
    military: { ground: 50, air: 55, naval: 40, missiles: 25 }, nukes: 0,
    delivery: ["air"], reach: 2500,
    personality: { aggression: 0.3, nuclear: 0.05, risk: 0.3, expansion: 0.15, loyalty: 0.8, paranoia: 0.5, vengeance: 0.4 },
    voice: "measured"
  },
  ITA: {
    name: "Italy", flag: "🇮🇹", iso2: "IT",
    leader: "Palazzo Chigi", doctrine: "NATO compliance; Mediterranean focus",
    capital: "Rome", coords: [41.9, 12.5], color: "#3d6db0",
    blocs: ["NATO", "EU"], gdp: 24,
    military: { ground: 40, air: 45, naval: 45, missiles: 25 }, nukes: 0,
    delivery: [], reach: 2000,
    personality: { aggression: 0.35, nuclear: 0.05, risk: 0.4, expansion: 0.15, loyalty: 0.7, paranoia: 0.5, vengeance: 0.4 },
    voice: "diplomatic"
  },
  ESP: {
    name: "Spain", flag: "🇪🇸", iso2: "ES",
    leader: "Moncloa Palace", doctrine: "NATO south flank",
    capital: "Madrid", coords: [40.42, -3.7], color: "#3d6db0",
    blocs: ["NATO", "EU"], gdp: 19,
    military: { ground: 35, air: 40, naval: 40, missiles: 20 }, nukes: 0,
    delivery: [], reach: 2000,
    personality: { aggression: 0.3, nuclear: 0.05, risk: 0.35, expansion: 0.1, loyalty: 0.75, paranoia: 0.45, vengeance: 0.4 },
    voice: "diplomatic"
  },
  POL: {
    name: "Poland", flag: "🇵🇱", iso2: "PL",
    leader: "Warsaw GHQ", doctrine: "Front-line deterrence; massive rearmament",
    capital: "Warsaw", coords: [52.23, 21.01], color: "#3d6db0",
    blocs: ["NATO", "EU"], gdp: 14,
    military: { ground: 55, air: 40, naval: 25, missiles: 30 }, nukes: 0,
    delivery: ["missile"], reach: 2000,
    personality: { aggression: 0.5, nuclear: 0.05, risk: 0.55, expansion: 0.2, loyalty: 0.85, paranoia: 0.85, vengeance: 0.65 },
    voice: "stern"
  },
  UKR: {
    name: "Ukraine", flag: "🇺🇦", iso2: "UA",
    leader: "Kyiv Bankova", doctrine: "Total defense; integration with NATO doctrine",
    capital: "Kyiv", coords: [50.45, 30.52], color: "#1f5e8a",
    blocs: ["NATO_LEAN"], gdp: 5,
    military: { ground: 55, air: 25, naval: 12, missiles: 30 }, nukes: 0,
    delivery: ["missile"], reach: 1500,
    personality: { aggression: 0.7, nuclear: 0.0, risk: 0.7, expansion: 0.0, loyalty: 0.85, paranoia: 0.9, vengeance: 0.85 },
    voice: "defiant"
  },
  BLR: {
    name: "Belarus", flag: "🇧🇾", iso2: "BY",
    leader: "Minsk", doctrine: "Russian client state",
    capital: "Minsk", coords: [53.9, 27.57], color: "#7a3434",
    blocs: ["CSTO"], gdp: 3,
    military: { ground: 25, air: 18, naval: 0, missiles: 18 }, nukes: 0,
    delivery: ["missile"], reach: 1500,
    personality: { aggression: 0.45, nuclear: 0.0, risk: 0.4, expansion: 0.1, loyalty: 0.4, paranoia: 0.6, vengeance: 0.4 },
    voice: "menacing"
  },
  CAN: {
    name: "Canada", flag: "🇨🇦", iso2: "CA",
    leader: "Ottawa", doctrine: "NATO/NORAD partner",
    capital: "Ottawa", coords: [45.42, -75.7], color: "#3d6db0",
    blocs: ["NATO", "FIVE_EYES"], gdp: 22,
    military: { ground: 25, air: 35, naval: 30, missiles: 10 }, nukes: 0,
    delivery: [], reach: 2500,
    personality: { aggression: 0.25, nuclear: 0.0, risk: 0.3, expansion: 0.1, loyalty: 0.9, paranoia: 0.4, vengeance: 0.35 },
    voice: "diplomatic"
  },
  AUS: {
    name: "Australia", flag: "🇦🇺", iso2: "AU",
    leader: "Canberra", doctrine: "AUKUS; Pacific deterrence",
    capital: "Canberra", coords: [-35.28, 149.13], color: "#3d6db0",
    blocs: ["FIVE_EYES", "QUAD", "AUKUS"], gdp: 18,
    military: { ground: 30, air: 40, naval: 45, missiles: 20 }, nukes: 0,
    delivery: [], reach: 4500,
    personality: { aggression: 0.35, nuclear: 0.05, risk: 0.4, expansion: 0.15, loyalty: 0.9, paranoia: 0.55, vengeance: 0.4 },
    voice: "blunt"
  },
  NZL: {
    name: "New Zealand", flag: "🇳🇿", iso2: "NZ",
    leader: "Wellington", doctrine: "Nuclear-free; Five Eyes intel",
    capital: "Wellington", coords: [-41.29, 174.78], color: "#3d6db0",
    blocs: ["FIVE_EYES"], gdp: 4,
    military: { ground: 8, air: 10, naval: 14, missiles: 0 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.2, nuclear: 0.0, risk: 0.2, expansion: 0.0, loyalty: 0.9, paranoia: 0.3, vengeance: 0.25 },
    voice: "diplomatic"
  },
  TWN: {
    name: "Taiwan", flag: "🇹🇼", iso2: "TW",
    leader: "Taipei Presidential Office", doctrine: "Porcupine strategy; asymmetric defense",
    capital: "Taipei", coords: [25.03, 121.57], color: "#5070a8",
    blocs: ["US_ALLIES"], gdp: 12,
    military: { ground: 35, air: 35, naval: 25, missiles: 30 }, nukes: 0,
    delivery: ["missile"], reach: 1500,
    personality: { aggression: 0.3, nuclear: 0.0, risk: 0.4, expansion: 0.0, loyalty: 0.85, paranoia: 0.95, vengeance: 0.5 },
    voice: "defiant"
  },
  VNM: {
    name: "Vietnam", flag: "🇻🇳", iso2: "VN",
    leader: "Hanoi Politburo", doctrine: "Bamboo diplomacy",
    capital: "Hanoi", coords: [21.03, 105.85], color: "#7a4a3a",
    blocs: [], gdp: 8,
    military: { ground: 40, air: 18, naval: 18, missiles: 18 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.4, nuclear: 0.0, risk: 0.45, expansion: 0.2, loyalty: 0.4, paranoia: 0.7, vengeance: 0.6 },
    voice: "stern"
  },
  IDN: {
    name: "Indonesia", flag: "🇮🇩", iso2: "ID",
    leader: "Jakarta", doctrine: "Active non-alignment",
    capital: "Jakarta", coords: [-6.2, 106.85], color: "#a37039",
    blocs: [], gdp: 15,
    military: { ground: 40, air: 25, naval: 25, missiles: 12 }, nukes: 0,
    delivery: [], reach: 2500,
    personality: { aggression: 0.3, nuclear: 0.05, risk: 0.4, expansion: 0.15, loyalty: 0.4, paranoia: 0.55, vengeance: 0.4 },
    voice: "diplomatic"
  },
  PHL: {
    name: "Philippines", flag: "🇵🇭", iso2: "PH",
    leader: "Manila", doctrine: "Renewed US alliance; SCS contestation",
    capital: "Manila", coords: [14.6, 120.98], color: "#5070a8",
    blocs: ["US_ALLIES"], gdp: 7,
    military: { ground: 25, air: 15, naval: 18, missiles: 5 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.4, nuclear: 0.0, risk: 0.5, expansion: 0.0, loyalty: 0.7, paranoia: 0.7, vengeance: 0.5 },
    voice: "blunt"
  },
  MEX: {
    name: "Mexico", flag: "🇲🇽", iso2: "MX",
    leader: "Mexico City", doctrine: "Non-intervention",
    capital: "Mexico City", coords: [19.43, -99.13], color: "#558e6a",
    blocs: [], gdp: 14,
    military: { ground: 25, air: 15, naval: 18, missiles: 5 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.2, nuclear: 0.0, risk: 0.3, expansion: 0.1, loyalty: 0.4, paranoia: 0.5, vengeance: 0.4 },
    voice: "diplomatic"
  },
  BRA: {
    name: "Brazil", flag: "🇧🇷", iso2: "BR",
    leader: "Brasília Planalto", doctrine: "Multipolarity; Global South leadership",
    capital: "Brasília", coords: [-15.79, -47.88], color: "#3a8553",
    blocs: ["BRICS"], gdp: 18,
    military: { ground: 35, air: 25, naval: 30, missiles: 12 }, nukes: 0,
    delivery: [], reach: 2500,
    personality: { aggression: 0.3, nuclear: 0.05, risk: 0.4, expansion: 0.2, loyalty: 0.4, paranoia: 0.45, vengeance: 0.4 },
    voice: "diplomatic"
  },
  ARG: {
    name: "Argentina", flag: "🇦🇷", iso2: "AR",
    leader: "Buenos Aires", doctrine: "Regional power; Falklands legacy",
    capital: "Buenos Aires", coords: [-34.6, -58.38], color: "#5fa3c2",
    blocs: [], gdp: 6,
    military: { ground: 18, air: 12, naval: 15, missiles: 5 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.3, nuclear: 0.05, risk: 0.45, expansion: 0.25, loyalty: 0.4, paranoia: 0.55, vengeance: 0.55 },
    voice: "stern"
  },
  EGY: {
    name: "Egypt", flag: "🇪🇬", iso2: "EG",
    leader: "Cairo", doctrine: "Suez gatekeeper; Arab League heavyweight",
    capital: "Cairo", coords: [30.04, 31.24], color: "#a37039",
    blocs: ["ARAB_LEAGUE"], gdp: 8,
    military: { ground: 50, air: 38, naval: 30, missiles: 22 }, nukes: 0,
    delivery: ["missile"], reach: 2000,
    personality: { aggression: 0.45, nuclear: 0.05, risk: 0.4, expansion: 0.25, loyalty: 0.4, paranoia: 0.6, vengeance: 0.5 },
    voice: "regal"
  },
  ZAF: {
    name: "South Africa", flag: "🇿🇦", iso2: "ZA",
    leader: "Pretoria", doctrine: "African leadership; non-aligned",
    capital: "Pretoria", coords: [-25.75, 28.19], color: "#3a8553",
    blocs: ["BRICS"], gdp: 6,
    military: { ground: 18, air: 12, naval: 12, missiles: 5 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.25, nuclear: 0.0, risk: 0.3, expansion: 0.05, loyalty: 0.4, paranoia: 0.4, vengeance: 0.3 },
    voice: "diplomatic"
  },
  NGA: {
    name: "Nigeria", flag: "🇳🇬", iso2: "NG",
    leader: "Abuja", doctrine: "West African anchor",
    capital: "Abuja", coords: [9.07, 7.49], color: "#558e6a",
    blocs: [], gdp: 7,
    military: { ground: 28, air: 14, naval: 14, missiles: 5 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.35, nuclear: 0.0, risk: 0.4, expansion: 0.15, loyalty: 0.3, paranoia: 0.55, vengeance: 0.4 },
    voice: "stern"
  },
  ETH: {
    name: "Ethiopia", flag: "🇪🇹", iso2: "ET",
    leader: "Addis Ababa", doctrine: "Horn of Africa power",
    capital: "Addis Ababa", coords: [9.03, 38.74], color: "#558e6a",
    blocs: [], gdp: 3,
    military: { ground: 22, air: 8, naval: 0, missiles: 5 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.45, nuclear: 0.0, risk: 0.5, expansion: 0.2, loyalty: 0.3, paranoia: 0.7, vengeance: 0.5 },
    voice: "stern"
  },
  SYR: {
    name: "Syria", flag: "🇸🇾", iso2: "SY",
    leader: "Damascus", doctrine: "Resistance axis client",
    capital: "Damascus", coords: [33.51, 36.29], color: "#3e7a55",
    blocs: ["AXIS_OF_RES"], gdp: 1,
    military: { ground: 18, air: 8, naval: 4, missiles: 12 }, nukes: 0,
    delivery: ["missile"], reach: 1000,
    personality: { aggression: 0.55, nuclear: 0.0, risk: 0.6, expansion: 0.15, loyalty: 0.35, paranoia: 0.85, vengeance: 0.7 },
    voice: "ideological"
  },
  YEM: {
    name: "Yemen", flag: "🇾🇪", iso2: "YE",
    leader: "Sanaa Houthi command", doctrine: "Asymmetric Red Sea interdiction",
    capital: "Sanaa", coords: [15.37, 44.19], color: "#3e7a55",
    blocs: ["AXIS_OF_RES"], gdp: 1,
    military: { ground: 14, air: 4, naval: 4, missiles: 18 }, nukes: 0,
    delivery: ["missile"], reach: 2000,
    personality: { aggression: 0.85, nuclear: 0.0, risk: 0.95, expansion: 0.05, loyalty: 0.5, paranoia: 0.6, vengeance: 0.85 },
    voice: "ideological"
  },
  LBN: {
    name: "Lebanon", flag: "🇱🇧", iso2: "LB",
    leader: "Beirut / Hezbollah", doctrine: "Hezbollah dominant; resistance bloc",
    capital: "Beirut", coords: [33.89, 35.5], color: "#3e7a55",
    blocs: ["AXIS_OF_RES"], gdp: 1,
    military: { ground: 14, air: 2, naval: 2, missiles: 18 }, nukes: 0,
    delivery: ["missile"], reach: 500,
    personality: { aggression: 0.7, nuclear: 0.0, risk: 0.85, expansion: 0.05, loyalty: 0.55, paranoia: 0.7, vengeance: 0.85 },
    voice: "ideological"
  },
  IRQ: {
    name: "Iraq", flag: "🇮🇶", iso2: "IQ",
    leader: "Baghdad", doctrine: "Caught between US and Iran",
    capital: "Baghdad", coords: [33.32, 44.36], color: "#a37039",
    blocs: [], gdp: 4,
    military: { ground: 22, air: 10, naval: 4, missiles: 8 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.4, nuclear: 0.0, risk: 0.5, expansion: 0.1, loyalty: 0.3, paranoia: 0.7, vengeance: 0.5 },
    voice: "stern"
  },
  ARE: {
    name: "UAE", flag: "🇦🇪", iso2: "AE",
    leader: "Abu Dhabi", doctrine: "Little Sparta; gulf power projection",
    capital: "Abu Dhabi", coords: [24.47, 54.37], color: "#608c4a",
    blocs: ["GULF"], gdp: 8,
    military: { ground: 22, air: 32, naval: 18, missiles: 12 }, nukes: 0,
    delivery: ["missile"], reach: 2000,
    personality: { aggression: 0.45, nuclear: 0.05, risk: 0.5, expansion: 0.3, loyalty: 0.6, paranoia: 0.6, vengeance: 0.5 },
    voice: "regal"
  },
  QAT: {
    name: "Qatar", flag: "🇶🇦", iso2: "QA",
    leader: "Doha", doctrine: "Mediator state; gas leverage",
    capital: "Doha", coords: [25.29, 51.53], color: "#608c4a",
    blocs: ["GULF"], gdp: 5,
    military: { ground: 6, air: 10, naval: 5, missiles: 4 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.25, nuclear: 0.0, risk: 0.45, expansion: 0.05, loyalty: 0.5, paranoia: 0.55, vengeance: 0.3 },
    voice: "diplomatic"
  },
  AFG: {
    name: "Afghanistan", flag: "🇦🇫", iso2: "AF",
    leader: "Kabul (Taliban)", doctrine: "Graveyard of empires",
    capital: "Kabul", coords: [34.53, 69.17], color: "#7a4a3a",
    blocs: [], gdp: 1,
    military: { ground: 14, air: 0, naval: 0, missiles: 4 }, nukes: 0,
    delivery: [], reach: 800,
    personality: { aggression: 0.55, nuclear: 0.0, risk: 0.85, expansion: 0.05, loyalty: 0.2, paranoia: 0.85, vengeance: 0.7 },
    voice: "ideological"
  },
  KAZ: {
    name: "Kazakhstan", flag: "🇰🇿", iso2: "KZ",
    leader: "Astana", doctrine: "Multi-vector",
    capital: "Astana", coords: [51.16, 71.47], color: "#7a3434",
    blocs: ["CSTO"], gdp: 4,
    military: { ground: 18, air: 8, naval: 0, missiles: 5 }, nukes: 0,
    delivery: [], reach: 1500,
    personality: { aggression: 0.25, nuclear: 0.0, risk: 0.35, expansion: 0.1, loyalty: 0.35, paranoia: 0.55, vengeance: 0.4 },
    voice: "measured"
  },
  ROU: { name: "Romania", flag: "🇷🇴", iso2: "RO", leader: "Bucharest", doctrine: "NATO eastern flank", capital: "Bucharest", coords: [44.43, 26.10], color: "#3d6db0", blocs: ["NATO","EU"], gdp: 6, military:{ground:25,air:20,naval:15,missiles:10}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.35,nuclear:0,risk:0.4,expansion:0.05,loyalty:0.85,paranoia:0.75,vengeance:0.4}, voice: "stern" },
  GRC: { name: "Greece", flag: "🇬🇷", iso2: "GR", leader: "Athens", doctrine: "NATO; rivalry with Türkiye", capital: "Athens", coords: [37.98, 23.73], color: "#3d6db0", blocs: ["NATO","EU"], gdp: 5, military:{ground:25,air:25,naval:25,missiles:10}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.4,nuclear:0,risk:0.45,expansion:0.05,loyalty:0.7,paranoia:0.75,vengeance:0.55}, voice: "diplomatic" },
  HUN: { name: "Hungary", flag: "🇭🇺", iso2: "HU", leader: "Budapest", doctrine: "NATO/EU dissenter", capital: "Budapest", coords: [47.5, 19.05], color: "#3d6db0", blocs: ["NATO","EU"], gdp: 4, military:{ground:18,air:10,naval:0,missiles:5}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.35,nuclear:0,risk:0.45,expansion:0.05,loyalty:0.25,paranoia:0.6,vengeance:0.4}, voice: "stern" },
  CZE: { name: "Czechia", flag: "🇨🇿", iso2: "CZ", leader: "Prague", doctrine: "NATO/EU", capital: "Prague", coords: [50.08, 14.43], color: "#3d6db0", blocs: ["NATO","EU"], gdp: 4, military:{ground:14,air:14,naval:0,missiles:4}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.3,nuclear:0,risk:0.35,expansion:0.05,loyalty:0.85,paranoia:0.6,vengeance:0.4}, voice: "diplomatic" },
  SWE: { name: "Sweden", flag: "🇸🇪", iso2: "SE", leader: "Stockholm", doctrine: "Newly NATO; total defense", capital: "Stockholm", coords: [59.33, 18.07], color: "#3d6db0", blocs: ["NATO","EU"], gdp: 6, military:{ground:18,air:25,naval:25,missiles:8}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.3,nuclear:0,risk:0.4,expansion:0.05,loyalty:0.85,paranoia:0.7,vengeance:0.4}, voice: "measured" },
  FIN: { name: "Finland", flag: "🇫🇮", iso2: "FI", leader: "Helsinki", doctrine: "NATO frontline; total defense", capital: "Helsinki", coords: [60.17, 24.94], color: "#3d6db0", blocs: ["NATO","EU"], gdp: 4, military:{ground:35,air:25,naval:15,missiles:8}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.35,nuclear:0,risk:0.45,expansion:0,loyalty:0.85,paranoia:0.85,vengeance:0.5}, voice: "stern" },
  NOR: { name: "Norway", flag: "🇳🇴", iso2: "NO", leader: "Oslo", doctrine: "NATO Arctic", capital: "Oslo", coords: [59.91, 10.75], color: "#3d6db0", blocs: ["NATO"], gdp: 6, military:{ground:14,air:25,naval:30,missiles:8}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.25,nuclear:0,risk:0.35,expansion:0,loyalty:0.9,paranoia:0.65,vengeance:0.35}, voice: "diplomatic" },
  NLD: { name: "Netherlands", flag: "🇳🇱", iso2: "NL", leader: "The Hague", doctrine: "NATO/EU", capital: "Amsterdam", coords: [52.37, 4.89], color: "#3d6db0", blocs: ["NATO","EU"], gdp: 11, military:{ground:18,air:30,naval:30,missiles:10}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.3,nuclear:0,risk:0.35,expansion:0.05,loyalty:0.85,paranoia:0.5,vengeance:0.4}, voice: "diplomatic" },
  SRB: { name: "Serbia", flag: "🇷🇸", iso2: "RS", leader: "Belgrade", doctrine: "Russia-leaning; non-aligned", capital: "Belgrade", coords: [44.79, 20.45], color: "#7a3434", blocs: [], gdp: 2, military:{ground:18,air:10,naval:0,missiles:5}, nukes:0, delivery:[], reach:800, personality:{aggression:0.55,nuclear:0,risk:0.6,expansion:0.25,loyalty:0.3,paranoia:0.8,vengeance:0.7}, voice: "defiant" },
  COL: { name: "Colombia", flag: "🇨🇴", iso2: "CO", leader: "Bogotá", doctrine: "US-aligned regional", capital: "Bogotá", coords: [4.71, -74.07], color: "#5070a8", blocs: ["US_ALLIES"], gdp: 5, military:{ground:25,air:14,naval:10,missiles:5}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.3,nuclear:0,risk:0.35,expansion:0.05,loyalty:0.6,paranoia:0.55,vengeance:0.4}, voice: "diplomatic" },
  VEN: { name: "Venezuela", flag: "🇻🇪", iso2: "VE", leader: "Caracas", doctrine: "Bolivarian socialism; anti-US", capital: "Caracas", coords: [10.49, -66.88], color: "#7a3434", blocs: [], gdp: 2, military:{ground:18,air:8,naval:5,missiles:5}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.55,nuclear:0,risk:0.7,expansion:0.3,loyalty:0.3,paranoia:0.85,vengeance:0.6}, voice: "ideological" },
  CUB: { name: "Cuba", flag: "🇨🇺", iso2: "CU", leader: "Havana", doctrine: "Anti-US holdout", capital: "Havana", coords: [23.13, -82.38], color: "#7a3434", blocs: [], gdp: 1, military:{ground:8,air:4,naval:2,missiles:2}, nukes:0, delivery:[], reach:500, personality:{aggression:0.3,nuclear:0,risk:0.5,expansion:0,loyalty:0.4,paranoia:0.85,vengeance:0.5}, voice: "ideological" },
  THA: { name: "Thailand", flag: "🇹🇭", iso2: "TH", leader: "Bangkok", doctrine: "Hedging power", capital: "Bangkok", coords: [13.75, 100.5], color: "#a37039", blocs: [], gdp: 7, military:{ground:25,air:14,naval:14,missiles:5}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.3,nuclear:0,risk:0.4,expansion:0.1,loyalty:0.4,paranoia:0.55,vengeance:0.4}, voice: "diplomatic" },
  MYS: { name: "Malaysia", flag: "🇲🇾", iso2: "MY", leader: "Kuala Lumpur", doctrine: "ASEAN balance", capital: "Kuala Lumpur", coords: [3.14, 101.69], color: "#a37039", blocs: [], gdp: 5, military:{ground:14,air:10,naval:14,missiles:4}, nukes:0, delivery:[], reach:1500, personality:{aggression:0.25,nuclear:0,risk:0.3,expansion:0.05,loyalty:0.4,paranoia:0.45,vengeance:0.3}, voice: "diplomatic" },
};

/* Bloc info — display name + tint */
const BLOCS = {
  NATO: { name: "NATO", color: "#3d6db0", brief: "North Atlantic Treaty Organization — Article 5 mutual defense" },
  EU: { name: "European Union", color: "#3a78c8", brief: "Economic + emerging defense union" },
  FIVE_EYES: { name: "Five Eyes", color: "#3d6db0", brief: "Anglosphere intelligence sharing" },
  QUAD: { name: "Quad", color: "#5070a8", brief: "US–India–Japan–Australia security dialogue" },
  AUKUS: { name: "AUKUS", color: "#3d6db0", brief: "Trilateral security pact" },
  US_ALLIES: { name: "US-aligned", color: "#5070a8", brief: "Bilateral US security treaties" },
  BRICS: { name: "BRICS+", color: "#a8585c", brief: "Brazil, Russia, India, China, South Africa+" },
  CSTO: { name: "CSTO", color: "#7a3434", brief: "Russia-led collective security" },
  CSTO_LEAN: { name: "Russia-aligned", color: "#7a3434", brief: "Strategic partner of Russia" },
  GULF: { name: "Gulf Council", color: "#608c4a", brief: "GCC monarchies" },
  AXIS_OF_RES: { name: "Axis of Resistance", color: "#3e7a55", brief: "Iran-led resistance network" },
  ARAB_LEAGUE: { name: "Arab League", color: "#a37039", brief: "Pan-Arab cooperation body" },
  CHN_AXIS: { name: "China partner", color: "#c44747", brief: "Strategic partner of China" },
  NATO_LEAN: { name: "NATO-leaning", color: "#1f5e8a", brief: "Aspirant / NATO partner" },
};

/* Starting alliances (mutual). Bloc memberships are derived elsewhere. */
const INITIAL_ALLIANCES = [
  ["USA","GBR"], ["USA","FRA"], ["USA","DEU"], ["USA","ITA"], ["USA","ESP"],
  ["USA","POL"], ["USA","CAN"], ["USA","JPN"], ["USA","KOR"], ["USA","TWN"],
  ["USA","ISR"], ["USA","AUS"], ["USA","NZL"], ["USA","TUR"], ["USA","NLD"],
  ["USA","ROU"], ["USA","GRC"], ["USA","CZE"], ["USA","SWE"], ["USA","FIN"],
  ["USA","NOR"], ["USA","HUN"], ["USA","SAU"], ["USA","ARE"], ["USA","QAT"],
  ["USA","UKR"], ["USA","PHL"], ["USA","COL"],
  ["GBR","FRA"], ["GBR","DEU"], ["FRA","DEU"], ["FRA","ITA"], ["DEU","POL"],
  ["RUS","BLR"], ["RUS","KAZ"], ["RUS","SYR"], ["RUS","IRN"], ["RUS","PRK"], ["RUS","CHN"],
  ["CHN","PAK"], ["CHN","PRK"], ["CHN","IRN"],
  ["IRN","SYR"], ["IRN","LBN"], ["IRN","YEM"], ["IRN","IRQ"],
  ["IND","RUS"],
  ["JPN","KOR"], ["AUS","JPN"], ["AUS","GBR"],
  ["SAU","ARE"], ["SAU","QAT"], ["EGY","SAU"],
  ["BRA","ZAF"], ["BRA","IND"],
];

/* Active wars at start */
const INITIAL_WARS = [
  { attacker: "RUS", defender: "UKR", since: 0 },
  { attacker: "ISR", defender: "LBN", since: 0 },
  { attacker: "ISR", defender: "YEM", since: 0 },
];

/* Hostility scores [-1, 1]. Defaults to 0 if unspecified. */
const INITIAL_RELATIONS = {
  "USA-RUS": -0.85, "USA-CHN": -0.55, "USA-PRK": -0.85, "USA-IRN": -0.75, "USA-VEN": -0.6, "USA-CUB": -0.45,
  "RUS-UKR": -0.95, "RUS-POL": -0.7, "RUS-GBR": -0.75, "RUS-FRA": -0.55, "RUS-DEU": -0.5, "RUS-FIN": -0.65, "RUS-SWE": -0.55, "RUS-ROU": -0.6, "RUS-NOR": -0.5,
  "CHN-TWN": -0.85, "CHN-IND": -0.55, "CHN-JPN": -0.65, "CHN-PHL": -0.6, "CHN-VNM": -0.4, "CHN-AUS": -0.4,
  "IND-PAK": -0.85, "IND-CHN": -0.55,
  "PRK-KOR": -0.95, "PRK-JPN": -0.7, "PRK-USA": -0.85,
  "IRN-ISR": -0.95, "IRN-SAU": -0.6, "IRN-USA": -0.75,
  "ISR-IRN": -0.95, "ISR-SYR": -0.7, "ISR-LBN": -0.85, "ISR-YEM": -0.7,
  "SAU-IRN": -0.6, "SAU-YEM": -0.55,
  "TUR-GRC": -0.4,
  "VEN-COL": -0.35,
  "SRB-HUN": 0.2,
};

/* Personality archetype tweaks for chaos mode (range modifiers) */
const CHAOS_PROFILES = ["zealot", "merchant", "hermit", "kingmaker", "warmonger", "pacifist", "trickster"];

/* Dominant national-flag color per country — used for flag-mode rendering.
   Picks the single most identifying color from each flag. Comprehensive
   coverage of every Natural Earth country so the world map looks alive,
   not blank, regardless of which countries the simulation models. */
const FLAG_COLORS = {
  // ---- Americas ----
  USA: "#3c3b6e", CAN: "#ff0000", MEX: "#006847", GTM: "#4997d0", BLZ: "#003f87",
  HND: "#0073cf", SLV: "#0047ab", NIC: "#0067c6", CRI: "#002b7f", PAN: "#005aa7",
  CUB: "#002a8f", HTI: "#00209f", DOM: "#002d62", JAM: "#009b3a", BHS: "#00abc9",
  TTO: "#ce1126", PRI: "#3d77c4",
  COL: "#fcd116", VEN: "#cf142b", GUY: "#009e49", SUR: "#377e3f", ECU: "#ffce00",
  PER: "#d91023", BRA: "#009c3b", BOL: "#d52b1e", PRY: "#d52b1e", URY: "#0038a8",
  ARG: "#74acdf", CHL: "#d52b1e", FLK: "#012169",
  // ---- Europe ----
  GBR: "#012169", IRL: "#169b62", ISL: "#02529c", NOR: "#ba0c2f", SWE: "#006aa7",
  FIN: "#003580", DNK: "#c8102e", FRA: "#0055a4", DEU: "#dd0000", NLD: "#ae1c28",
  BEL: "#fdda24", LUX: "#00a3e0", CHE: "#d52b1e", AUT: "#ed2939", ITA: "#009246",
  ESP: "#aa151b", PRT: "#006600", AND: "#fedf00", MLT: "#cf142b", VAT: "#ffe000",
  SMR: "#5eb6e4", LIE: "#002b7f", MCO: "#ce1126",
  POL: "#dc143c", CZE: "#11457e", SVK: "#0b4ea2", HUN: "#cd2a3e", AUT_DUP: "#ed2939",
  SVN: "#005ea6", HRV: "#171796", BIH: "#002395", SRB: "#0c4076", MNE: "#d4af37",
  MKD: "#d20000", ALB: "#e41e20", KOS: "#244aa5", BGR: "#00966e", ROU: "#002b7f",
  MDA: "#0057b7", GRC: "#0d5eaf", CYP: "#d57800", TUR: "#e30a17",
  BLR: "#d22730", UKR: "#0057b7", RUS: "#d52b1e",
  EST: "#0072ce", LVA: "#9e3039", LTU: "#fdb913",
  // ---- Asia ----
  CHN: "#de2910", JPN: "#bc002d", KOR: "#003478", PRK: "#024fa2", TWN: "#000095",
  MNG: "#c4272f", HKG: "#de2910",
  IND: "#ff9933", PAK: "#01411c", BGD: "#006a4e", LKA: "#8d153a", NPL: "#dc143c",
  BTN: "#ffcd00", MDV: "#d21034", AFG: "#078930",
  VNM: "#da251d", LAO: "#ce1126", KHM: "#032ea1", THA: "#a51931", MMR: "#fecb00",
  MYS: "#010066", IDN: "#ff0000", PHL: "#0038a8", BRN: "#f7e017", SGP: "#ed2939",
  TLS: "#dc241f", PNG: "#ce1126",
  KAZ: "#00afca", UZB: "#1eb53a", TKM: "#00853f", KGZ: "#ff0000", TJK: "#cc0000",
  // ---- Middle East ----
  IRN: "#239f40", IRQ: "#cd0000", SYR: "#ce1126", LBN: "#ed1c24", ISR: "#0038b8",
  PSE: "#149954", JOR: "#007a3d", SAU: "#006c35", YEM: "#ce1126", OMN: "#db161b",
  ARE: "#00732f", QAT: "#8d1b3d", BHR: "#ce1126", KWT: "#007a3d",
  // ---- Africa ----
  EGY: "#ce1126", LBY: "#239e46", DZA: "#006233", TUN: "#e70013", MAR: "#c1272d",
  SDN: "#d21034", SSD: "#078930", ETH: "#078930", ERI: "#12ad2b", SOM: "#4189dd",
  DJI: "#6ab2e7", KEN: "#006600", TZA: "#1eb53a", UGA: "#fcdc04", RWA: "#20603d",
  BDI: "#1eb53a", COD: "#007fff", COG: "#009543", AGO: "#cc092f", ZMB: "#198a00",
  ZWE: "#078e3a", MOZ: "#007168", MWI: "#000000", MDG: "#fc3d32", MUS: "#ea2839",
  NAM: "#003580", BWA: "#75aadb", LSO: "#00209f", SWZ: "#3e5b9e", ZAF: "#007a4d",
  NGA: "#008751", GHA: "#fcd116", TGO: "#006a4e", BEN: "#008751", BFA: "#ef2b2d",
  NER: "#e05206", MLI: "#14b53a", SEN: "#00853f", GIN: "#ce1126", GMB: "#ce1126",
  CIV: "#f77f00", LBR: "#bf0a30", SLE: "#1eb53a", CMR: "#007a3d", TCD: "#002664",
  CAF: "#003082", GAB: "#3a75c4", GNQ: "#3e9a00", GNB: "#ce1126", MRT: "#006233",
  ESH: "#000000", CPV: "#003893", STP: "#12ad2b", COM: "#0db14b", SYC: "#003a8c",
  // ---- Oceania ----
  AUS: "#012169", NZL: "#012169", FJI: "#68bfe5", VUT: "#009543", SLB: "#0051ba",
  WSM: "#002b7f", TON: "#c10000", KIR: "#e73e2c", NCL: "#0033ff", PYF: "#dc143c",
  // ---- Polar / odds ----
  GRL: "#d00c33", ATA: "#bdbdc2", "-99": "#bdbdc2",
};

