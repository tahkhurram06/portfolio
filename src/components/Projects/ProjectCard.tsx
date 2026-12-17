"use client";

import Image from "next/image";
import type { PointerEvent } from "react";
import { FaGithub } from "react-icons/fa6";
import type { Project } from "../../lib/projects";

/** Feeds the pointer position to the card's spotlight gradient. */
function trackPointer(e: PointerEvent<HTMLDivElement>) {
  const card = e.currentTarget;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  card.style.setProperty("--my", `${e.clientY - rect.top}px`);
}

export default function ProjectCard({ project }: { project: Project }) {
  const {
    title,
    description,
    tags,
    href,
    githubHref,
    image,
    gradient,
    labelColor,
  } = project;

  // Hover lift lives on the outer wrapper; the card's border/background
  // react through group-hover. This keeps the card itself free of
  // transforms, so the GitHub link's z-index reliably sits above the
  // full-card overlay link below.
  return (
    <div
      onPointerMove={trackPointer}
      className="group/card relative h-full rounded-2xl transition-[translate,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_-18px_color-mix(in_srgb,var(--accent)_55%,transparent)]"
    >
      <div className="surfaceCard relative flex h-full flex-col overflow-hidden rounded-2xl border border-(--surface-border) bg-(--surface-bg) transition-colors duration-300 group-hover/card:border-(--surface-border-hover)">
        <div className="relative aspect-21/10 overflow-hidden border-b border-(--surface-border)">
          {image ? (
            <Image
              src={image}
              alt={title}
              fill
              className="object-cover object-top transition-transform duration-700 ease-out group-hover/card:scale-[1.07] motion-reduce:transition-none"
              sizes="(min-width: 640px) 480px, 85vw"
            />
          ) : (
            // No screenshot yet — show the project's gradient with its
            // title instead of an unrelated placeholder image.
            <div
              className="flex h-full w-full items-center justify-center px-4 text-center"
              style={{ background: gradient }}
            >
              <span
                className="text-[16px] font-extrabold tracking-wide"
                style={{ color: labelColor ?? "#ffffff" }}
              >
                {title}
              </span>
            </div>
          )}

          {href && (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-end justify-end bg-linear-to-t from-black/55 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-300 group-focus-within/card:opacity-100 group-hover/card:opacity-100"
            >
              <span className="translate-y-2 rounded-full bg-(--accent-2) px-3 py-1.5 text-[12px] font-semibold text-(--accent-2-text) transition-transform duration-300 group-hover/card:translate-y-0">
                View live ↗
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <p className="mb-1 text-[16px] font-bold text-foreground transition-colors duration-300 group-hover/card:text-(--accent)">
            {title}
          </p>
          <p className="mb-3 text-[13px] leading-relaxed text-(--muted)">
            {description}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[color-mix(in_srgb,var(--accent-2)_16%,transparent)] px-2.5 py-1 text-[11px] text-(--accent-2)"
              >
                {tag}
              </span>
            ))}

            {githubHref && (
              // The slot keeps its size; the link grows leftwards over the
              // tags. Widening in the row would wrap it to a new line, away
              // from the pointer, and make it flicker.
              <span className="relative z-10 ml-auto h-7 w-7 shrink-0">
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${title} on GitHub`}
                  className="group/gh absolute top-0 right-0 flex h-7 w-max items-center overflow-hidden rounded-full border border-(--surface-border) bg-background text-foreground transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:border-(--accent-2) hover:pr-3 hover:text-(--accent-2) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                    <FaGithub size={15} />
                  </span>
                  <span className="flex max-w-0 items-center gap-1 overflow-hidden text-[11px] font-medium whitespace-nowrap opacity-0 transition-all delay-75 duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/gh:max-w-35 group-hover/gh:opacity-100">
                    View on GitHub <span aria-hidden="true">→</span>
                  </span>
                </a>
              </span>
            )}
          </div>
        </div>

        {/* Spotlight that follows the pointer. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
          style={{
            background:
              "radial-gradient(300px circle at var(--mx, 50%) var(--my, 50%), color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)",
          }}
        />
      </div>

      {/* Stretched link: a real <a> covering the whole card, so middle-click,
          right-click "copy link" and open-in-new-tab all work. It's a sibling
          of the card (not a wrapper), so it never nests inside or around the
          GitHub <a>, which sits above it via z-10. */}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={title}
          className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent) focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        />
      )}
    </div>
  );
}
