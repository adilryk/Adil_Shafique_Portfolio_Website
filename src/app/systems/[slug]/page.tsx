import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExplainerSlot } from "@/components/explainers/ExplainerSlot";
import { ProjectLinks } from "@/components/ProjectLinks";
import { getNextSystem, getSystem, systems } from "@/data/systems";

interface SystemPageProps {
  readonly params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return systems.map((system) => ({ slug: system.slug }));
}

export async function generateMetadata({ params }: SystemPageProps): Promise<Metadata> {
  const system = getSystem((await params).slug);
  return system ? { title: system.name, description: system.summary } : {};
}

export default async function SystemPage({ params }: SystemPageProps) {
  const system = getSystem((await params).slug);
  if (!system) notFound();
  const next = getNextSystem(system.slug);

  return (
    // Keyed, so going from one project to the next starts from fresh elements.
    <article key={system.slug} className="over-field page-gutter pt-16 md:pt-24">
      <header>
        <p className="telemetry flex flex-wrap gap-x-6 text-muted">
          <span>{system.kind}</span>
          <span>{system.period}</span>
        </p>
        <h1 className="mt-5 max-w-[16ch] text-[clamp(2.5rem,13vw,3rem)] md:text-7xl">{system.name}</h1>
        <p className="mt-7 max-w-[56ch] text-xl leading-relaxed text-ink/80">{system.summary}</p>
        <ProjectLinks system={system} />
      </header>

      <section aria-labelledby="results-heading" className="mt-16 border-t border-hairline pt-8">
        <h2 id="results-heading" className="text-2xl">
          Results
        </h2>
        {system.metrics.length > 0 && (
          <dl className="mt-8 flex flex-wrap items-end gap-x-16 gap-y-8">
            {system.metrics.map((metric) => (
              <div key={metric.label} className="flex flex-col-reverse">
                <dt className="mt-2 text-ink/80">{metric.label}</dt>
                <dd
                  className={`font-display leading-none tracking-[-0.03em] tabular-nums ${
                    metric.value.length > 8 ? "text-4xl md:text-5xl" : "text-5xl md:text-6xl"
                  }`}
                >
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-8 max-w-[62ch] text-ink/80">{system.evidence}</p>
      </section>

      <section aria-labelledby="flow-heading" className="mt-20">
        <h2 id="flow-heading" className="mb-8 text-3xl md:text-4xl">
          How it runs
        </h2>
        <ExplainerSlot system={system} />
      </section>

      <section aria-labelledby="build-heading" className="mt-20">
        <h2 id="build-heading" className="text-3xl md:text-4xl">
          How it’s built
        </h2>
        <div className="mt-10 grid gap-x-16 gap-y-10 lg:grid-cols-2">
          {system.sections.map((section) => (
            <div key={section.title} data-reveal-item="">
              <h3 className="text-xl tracking-[-0.02em]">{section.title}</h3>
              <p className="mt-3 max-w-[60ch] text-ink/80">{section.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="stack-heading" className="mt-20 border-t border-hairline pt-8">
        <h2 id="stack-heading" className="text-2xl">
          Stack
        </h2>
        <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm text-ink/80">
          {system.stack.map((tool) => (
            <li key={tool}>{tool}</li>
          ))}
        </ul>
      </section>

      <nav
        aria-label="More projects"
        className="mt-20 flex flex-wrap items-baseline-last justify-between gap-6 border-t border-hairline pt-8 print:hidden"
      >
        <Link href={`/systems/${next.slug}`} className="press group">
          <span className="block text-muted">Next project</span>
          <span className="mt-1 block font-display text-2xl tracking-[-0.03em] group-hover:text-accent md:text-3xl">
            {next.name}
          </span>
        </Link>
        <Link href="/systems" className="text-link flex min-h-11 items-center">
          All projects
        </Link>
      </nav>
    </article>
  );
}
