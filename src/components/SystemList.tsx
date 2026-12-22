import Link from "next/link";
import { systems, type System } from "@/data/systems";

interface SystemRowProps {
  readonly system: System;
  /** Heading level for the project name. */
  readonly headingLevel: "h2" | "h3";
  readonly showStack?: boolean;
  readonly isHidden?: boolean;
}

/** One project beside its results, so a claim is never far from its test. */
export function SystemRow({
  system,
  headingLevel: Heading,
  showStack = false,
  isHidden = false,
}: SystemRowProps) {
  return (
    <li
      hidden={isHidden}
      className="group relative grid gap-x-10 border-t border-hairline py-9 hover:border-accent md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-baseline md:py-12"
    >
      <p className="telemetry text-muted md:col-span-2">
        {system.id} <span className="ml-3">{system.period}</span>
      </p>
      <div className="mt-3">
        <Heading className="text-2xl md:text-3xl">
          <Link
            href={`/systems/${system.slug}`}
            className="group-hover:text-accent after:absolute after:inset-0"
          >
            {system.name}
          </Link>
        </Heading>
        <p className="mt-3 max-w-[58ch] text-ink/80">{system.summary}</p>
        {showStack && (
          <p className="mt-5 max-w-[70ch] font-mono text-sm text-muted">
            {system.stack.join(", ")}
          </p>
        )}
      </div>
      {/* Shares a baseline with the name. The first figure is taller, so it may rise past it. */}
      {system.metrics.length > 0 ? (
        <dl className="mt-6 flex flex-col gap-3 md:-mt-2">
          {system.metrics.map((metric, index) => (
            <div key={metric.label} className="flex flex-col">
              <dt className="order-last text-sm text-muted">{metric.label}</dt>
              <dd
                className={`font-display tracking-[-0.03em] tabular-nums ${
                  index === 0 ? "text-5xl leading-none" : "text-xl leading-tight"
                }`}
              >
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-6 text-sm text-muted md:mt-0">{system.kind}, no benchmark claimed</p>
      )}
    </li>
  );
}

export function SystemList({ headingLevel }: Pick<SystemRowProps, "headingLevel">) {
  return (
    <ul className="border-b border-hairline">
      {systems.map((system) => (
        <SystemRow key={system.id} system={system} headingLevel={headingLevel} />
      ))}
    </ul>
  );
}
