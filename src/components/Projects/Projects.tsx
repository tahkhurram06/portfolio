"use client";

import Link from "next/link";
import { projects } from "../../lib/projects";
import Reveal from "../Reveal/Reveal";
import ProjectCard from "./ProjectCard";
import ProjectSlider from "./ProjectSlider";

type ProjectsProps = {
  /** Show a "View all projects" button linking to /projects. */
  showViewAll?: boolean;
  /** Slider (homepage) instead of the full grid (/projects page). */
  slider?: boolean;
  /** Render the heading as the page's <h1> (the /projects page). */
  pageTitle?: boolean;
};

export default function Projects({
  showViewAll,
  slider = false,
  pageTitle = false,
}: ProjectsProps) {
  const Heading = pageTitle ? "h1" : "h2";

  return (
    <section>
      <Reveal>
        <Heading
          className="mb-5 text-[22px] font-bold sm:mb-6 sm:text-2xl"
          style={{ color: "var(--foreground)" }}
        >
          Projects
        </Heading>
      </Reveal>

      {slider ? (
        <Reveal delay={100}>
          <ProjectSlider projects={projects} />
        </Reveal>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {projects.map((project, i) => (
            <Reveal key={project.title} delay={(i % 2) * 100}>
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </div>
      )}

      {showViewAll && (
        <Reveal className="mt-8 flex justify-center">
          <Link
            href="/projects"
            className="group/all rounded-full border border-(--surface-border) bg-(--surface-bg) px-6 py-2.5 text-sm font-semibold text-foreground transition-all duration-250 hover:-translate-y-0.5 hover:border-(--accent-2) hover:text-(--accent-2) hover:shadow-(--shadow-surface) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            View all projects{" "}
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-250 group-hover/all:translate-x-1"
            >
              →
            </span>
          </Link>
        </Reveal>
      )}
    </section>
  );
}
