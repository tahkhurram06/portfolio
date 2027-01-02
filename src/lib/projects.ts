export type Project = {
  title: string;
  description: string;
  tags: string[];
  gradient: string;
  labelColor?: string;
  /** Live deployed demo — the whole card links here. */
  href?: string;
  /** Optional GitHub repo — rendered as a small icon link on the card. */
  githubHref?: string;
  /** Optional screenshot/preview image. Shown instead of the gradient+title header when set. Put the file in /public and reference it as e.g. "/projects/shopco.png". */
  image?: string;
};

export const projects: Project[] = [
  {
    title: "KaamConnect",
    description:
      "House-shifting marketplace connecting customers with verified drivers and workers — live GPS tracking, QR-coded item tracking, and booking management end to end.",
    tags: ["React", "Node.js", "Express", "PostgreSQL", "Prisma"],
    gradient: "linear-gradient(135deg, #0d9488, #2dd4bf)",
    href: "https://kaamconnect-frontend.vercel.app/",
    githubHref: "https://github.com/tahkhurram06/kaamconnect-frontend",
    image: "/projects/kaamconnect.png",
  },
  {
    title: "Qatra",
    description:
      "Report leaks and flooded streets in Karachi on a live map, with Urdu voice input, Gemini photo checks and water tanker tracking. Built for a hack day.",
    tags: ["Next.js", "TypeScript", "PostgreSQL", "Gemini API"],
    gradient: "linear-gradient(135deg, #0f766e, #2dd4bf)",
    href: "https://qatra-virid.vercel.app",
    githubHref: "https://github.com/tahkhurram06/qatra",
    image: "/projects/qatra.png",
  },
  {
    title: "SiteScope",
    description:
      "Free website audit in plain English: a score out of 100 and a ranked fix list for security, SEO, accessibility and speed. Safe to point at any URL, with a CLI and a GitHub Action.",
    tags: ["Next.js", "TypeScript", "PostgreSQL", "GitHub Actions"],
    gradient: "linear-gradient(135deg, #0d9488, #2dd4bf)",
    href: "https://sitescope-liart.vercel.app",
    githubHref: "https://github.com/tahkhurram06/sitescope",
    image: "/projects/sitescope.png",
  },
  {
    title: "City Pulse",
    description:
      "Live 3D map of Boston's buses, trains and ferries, with real-time arrivals, service alerts, stats and time-lapse replay.",
    tags: ["JavaScript", "MapLibre GL", "MBTA API"],
    gradient: "linear-gradient(135deg, #0f766e, #2dd4bf)",
    href: "https://city-pulse-olive.vercel.app",
    githubHref: "https://github.com/tahkhurram06/city-pulse",
    image: "/projects/city-pulse.jpg",
  },
  {
    title: "Orbit Lab",
    description:
      "3D gravity sandbox: throw planets, crash galaxies and bend light around a black hole. Rewind time, play missions and share your universe.",
    tags: ["JavaScript", "WebGL2", "Physics"],
    gradient: "linear-gradient(135deg, #0d9488, #2dd4bf)",
    href: "https://orbit-lab-chi.vercel.app",
    githubHref: "https://github.com/tahkhurram06/orbit-lab",
    image: "/projects/orbit-lab.jpg",
  },
   {
    title: "SMIT Portal Mockup",
    description:
      "Mockup of a student portal LMS, inspired by SMIT's actual system.",
    tags: ["Next.js", "TypeScript"],
    gradient: "linear-gradient(135deg, #0d9488, #2dd4bf)",
    href: "https://smit-portal-mockup.vercel.app/",
    githubHref: "https://github.com/tahkhurram06/smit-portal-mockup",
    image: "/projects/smit-portal.png",
  },
  {
    title: "Compare-Ex",
    description:
      "Browse mobile phone models with specs and side-by-side comparisons.",
    tags: ["React", "Vite"], // adjust to whatever you actually used
    gradient: "linear-gradient(135deg, #0f766e, #2dd4bf)",
    href: "https://compare-ex.vercel.app",
    githubHref: "https://github.com/tahkhurram06/compare-ex", // optional, if public
    image: "/projects/compare-ex.png",
  },
  {
    title: "SHOP.CO",
    description: "Fashion storefront built with React and Vite.",
    tags: ["React", "Vite"],
    gradient: "linear-gradient(135deg, #0d9488, #5eead4)",
    href: "https://shopco-project00.netlify.app/",
    githubHref: "https://github.com/tahkhurram06/Shop.co",
    image: "/projects/shop.co.png",
  },
];