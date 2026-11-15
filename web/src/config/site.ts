export interface SiteConfig {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  contactEmail: string;
  legalEntity: string;
  address: {
    campus: string;
    street: string;
    area: string;
    city: string;
    state: string;
    country: string;
    full: string;
  };
  coordinates: {
    lat: number;
    lng: number;
  };
  url: string;
  links: {
    github?: string;
    twitter?: string;
    linkedin?: string;
  };
  socialLinks: Array<{ label: string; href: string }>;
  nav: Array<{ label: string; href: string }>;
  academicDisclaimer: string;
}

export const siteConfig: SiteConfig = {
  name: "CampusConnect",
  shortName: "CampusConnect",
  tagline: "Real-Time Carpool & Transit Synchronizer for University Students",
  description:
    "An intelligent, algorithmic carpooling and transit synchronizer built for students and faculty at VIT Pune, powered by DAA core algorithms.",
  contactEmail: "ved.m136@gmail.com",
  legalEntity: "Ved",
  address: {
    campus: "VIT Pune",
    street: "666, Upper Indira Nagar / Kondhwa Campus",
    area: "Kondhwa (Bibwewadi)",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    full: "VIT Pune campus, Kondhwa (Bibwewadi), Pune, Maharashtra, India",
  },
  coordinates: {
    lat: 18.4636,
    lng: 73.8682,
  },
  url: typeof window !== "undefined" ? window.location.origin : "http://localhost:5173",
  links: {},
  // Intentionally empty array per specification: no fake URLs; footer hides social section if empty.
  socialLinks: [],
  nav: [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Find Pool", href: "/find-pool" },
    { label: "Create Pool", href: "/create-pool" },
    { label: "My Rides", href: "/my-rides" },
    { label: "Schedules", href: "/schedules" },
    { label: "Gate Traffic", href: "/traffic" },
    { label: "Algorithm Lab", href: "/algo-lab" },
    { label: "Demo & GPS", href: "/demo" },
  ],
  academicDisclaimer:
    "CampusConnect is an academic university project developed by Ved for the Design and Analysis of Algorithms course at VIT Pune. It is not a commercial transport service. All fare calculations are strictly simulated and no monetary transactions occur.",
};

export default siteConfig;
