export type TimelineEntry = {
  year: string;
  title: string;
  description: string;
};

export const timeline: TimelineEntry[] = [
  {
    year: "2024",
    title: "Started learning web development",
    description:
      "Began self-teaching HTML, CSS, and JavaScript through hands-on projects.",
  },
  {
    year: "2025",
    title: "Moved into React and modern tooling",
    description:
      "Built multiple frontend projects with React, Vite, and Next.js — focusing on animation and UI polish.",
  },
  {
    year: "2026",
    title: "Shipping full-stack applications",
    description:
      "Built KaamConnect end to end — a Node/Express and PostgreSQL backend behind a React frontend — and shipped this portfolio site.",
  },
];