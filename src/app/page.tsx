import Link from "next/link";
import { PipelineShowcase } from "@/components/PipelineShowcase";
import { SystemList } from "@/components/SystemList";
import { profile } from "@/data/profile";

export default function HomePage() {
  return (
    <>
      <PipelineShowcase>
        <section className="flex flex-col justify-end md:min-h-[calc(100svh-var(--hud-top)-var(--hud-bottom))]">
          <div className="page-gutter -mt-6 pb-12 md:mt-0 md:py-16">
            <h1 className="over-field max-w-[13ch] text-[clamp(2.75rem,8vw,7rem)] leading-[0.96]">
              I build LLM systems, then test what they claim.
            </h1>
            {/* From md up the field starts 42% across, so this stops there. */}
            <p className="over-field mt-8 max-w-[46ch] text-lg text-ink/80 md:max-w-[min(46ch,42%)]">
              I’m {profile.name}, an applied AI engineer in {profile.location}. I work on
              evaluated LLM systems, multi-agent workflows and the full-stack products around
              them.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                href="/systems"
                className="flex min-h-12 items-center bg-accent px-6 font-semibold text-void hover:bg-ink"
              >
                See the projects
              </Link>
              <a
                href={`mailto:${profile.email}`}
                className="flex min-h-12 items-center border border-white/25 bg-void px-6 font-semibold hover:border-accent"
              >
                Email Adil
              </a>
            </div>
          </div>
        </section>
      </PipelineShowcase>

      <section className="page-gutter pt-20 md:pt-28" aria-labelledby="results-heading">
        <h2 id="results-heading" className="mb-12 max-w-[20ch] text-4xl md:text-5xl">
          Four projects, with the numbers behind them
        </h2>
        <SystemList headingLevel="h3" />
      </section>
    </>
  );
}
