import Link from "next/link";
import { systems, type System } from "@/data/systems";

interface ProjectCardProps {
  readonly system: System;
  /** Heading level for the project name. */
  readonly headingLevel: "h2" | "h3";
  readonly showStack?: boolean;
}

/** Longer than this and the headline is words, which need a smaller size than figures. */
const FIGURE_LENGTH = 8;

/** One project above its result, so a claim is never far from its test. */
function ProjectCard({ system, headingLevel: Heading, showStack = false }: ProjectCardProps) {
  const headline = system.highlight ?? system.metrics[0];
  const others = system.metrics.filter((metric) => metric !== headline);

  return (
    <article data-glow="" className="glow-card h-full">
      <div className="glow-card-face flex flex-col p-6 md:p-8">
        <p className="telemetry flex flex-wrap justify-between gap-x-6 text-muted">
          <span>{system.kind}</span>
          <span>{system.period}</span>
        </p>
        <Heading className="mt-5 text-2xl md:text-3xl">
          {/* The link covers the whole card. */}
          <Link href={`/systems/${system.slug}`} className="after:absolute after:inset-0 after:z-10">
            {system.name}
          </Link>
        </Heading>
        <p className="mt-3 max-w-[58ch] text-ink/80">{system.summary}</p>
        {showStack && (
          <p className="mt-5 max-w-[70ch] font-mono text-sm text-muted">
            {system.stack.join(", ")}
          </p>
        )}
        <dl className="mt-auto flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-8">
          {headline && (
            <div className="flex flex-col-reverse">
              <dt className="mt-2 text-sm text-ink/80">{headline.label}</dt>
              <dd
                className={`font-display leading-none tracking-[-0.03em] text-accent tabular-nums ${
                  headline.value.length > FIGURE_LENGTH ? "text-3xl" : "text-5xl md:text-6xl"
                }`}
              >
                {headline.value}
              </dd>
            </div>
          )}
          {others.length > 0 && (
            <div className="flex gap-x-6">
              {others.map((metric) => (
                <div key={metric.label} className="flex max-w-[16ch] flex-col-reverse">
                  <dt className="mt-1 text-sm leading-snug text-muted">{metric.label}</dt>
                  <dd className="font-display text-xl leading-tight tracking-[-0.03em] tabular-nums">
                    {metric.value}
                  </dd>
                </div>
              ))}
            </div>
          )}
        </dl>
      </div>
    </article>
  );
}

export function SystemList({
  headingLevel,
  showStack,
}: Pick<ProjectCardProps, "headingLevel" | "showStack">) {
  return (
    <ul className="grid gap-4 md:gap-5 lg:grid-cols-2">
      {systems.map((system) => (
        <li key={system.id} data-reveal-item="">
          <ProjectCard system={system} headingLevel={headingLevel} showStack={showStack} />
        </li>
      ))}
    </ul>
  );
}
