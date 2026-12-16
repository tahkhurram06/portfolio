"use client";

import { useEffect, useRef, useState } from "react";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa6";
import type { Project } from "../../lib/projects";
import usePrefersReducedMotion from "../../lib/usePrefersReducedMotion";
import ProjectCard from "./ProjectCard";

const arrowClass =
  "flex h-10 w-10 items-center justify-center rounded-full border border-(--surface-border) bg-(--surface-bg) text-foreground transition-all duration-250 enabled:hover:-translate-y-0.5 enabled:hover:border-(--accent-2) enabled:hover:text-(--accent-2) disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)";

/** Distance between two neighbouring cards. */
function stepOf(track: HTMLElement) {
  const [first, second] = track.children as HTMLCollectionOf<HTMLElement>;
  return second ? second.offsetLeft - first.offsetLeft : track.clientWidth;
}

/** Swipeable, snapping row of project cards with arrows and dots. */
export default function ProjectSlider({ projects }: { projects: Project[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  // `count` is the number of places the slider can stop, not of cards:
  // with two cards visible, four projects give three stops.
  const [{ index, count }, setPosition] = useState({ index: 0, count: 1 });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const update = () => {
      if (!track.clientWidth) return; // not laid out yet
      const step = stepOf(track);
      const max = track.scrollWidth - track.clientWidth;
      const stops = Math.round(max / step) + 1;
      const current =
        max - track.scrollLeft < 2
          ? stops - 1
          : Math.round(track.scrollLeft / step);
      setPosition({ index: current, count: stops });
    };

    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, []);

  const goTo = (target: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({
      left: target * stepOf(track),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Projects">
      <ul
        ref={trackRef}
        className="-mx-1 flex snap-x snap-mandatory scroll-px-1 gap-4 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {projects.map((project) => (
          <li
            key={project.title}
            className="w-[85%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)]"
          >
            <ProjectCard project={project} />
          </li>
        ))}
      </ul>

      {count > 1 && (
        <div className="mt-4 flex items-center justify-center gap-4">
          <button
            type="button"
            className={arrowClass}
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label="Previous project"
          >
            <FaArrowLeft size={14} />
          </button>

          <div className="flex items-center gap-1">
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show slide ${i + 1} of ${count}`}
                aria-current={i === index}
                className="group/dot flex h-6 items-center px-1 focus-visible:outline-none"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-300 group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-(--accent) ${i === index ? "w-6 bg-(--accent)" : "w-2 bg-(--surface-border-hover) group-hover/dot:bg-(--accent)"}`}
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            className={arrowClass}
            onClick={() => goTo(index + 1)}
            disabled={index === count - 1}
            aria-label="Next project"
          >
            <FaArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
