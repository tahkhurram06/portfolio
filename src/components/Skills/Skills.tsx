"use client";

import { skills } from "../../lib/skills";
import Reveal from "../Reveal/Reveal";
import SkillPill from "./SkillPill";

export default function Skills() {
  return (
    <section>
      <Reveal>
        <h2
          className="mb-7 text-[22px] font-bold sm:mb-8 sm:text-2xl"
          style={{ color: "var(--foreground)" }}
        >
          Skills
        </h2>
      </Reveal>

      <div className="flex flex-wrap justify-center gap-3 sm:gap-3.5 min-[801px]:justify-start">
        {skills.map((skill, i) => (
          <Reveal key={skill.name} delay={i * 45}>
            <SkillPill
              name={skill.name}
              icon={skill.icon}
              color={skill.color}
              mono={skill.mono}
            />
          </Reveal>
        ))}
      </div>
    </section>
  );
}