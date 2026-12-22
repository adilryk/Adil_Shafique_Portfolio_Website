import Link from "next/link";
import { HomeChoreography } from "@/components/canvas/HomeChoreography";
import { PipelineSection } from "@/components/PipelineSection";
import { SystemList } from "@/components/SystemList";
import { CV_FILENAME, profile } from "@/data/profile";

export default function HomePage() {
  return (
    <HomeChoreography>
      {/* Leaves a strip at the bottom of the screen where the projects show. */}
      <section
        data-stage-hero=""
        className="relative flex flex-col justify-end md:min-h-[calc(100svh-var(--hud-top)-var(--hud-bottom)-5rem)]"
      >
        {/* Where the particle field sits: above the headline on a phone, beside it from md up. */}
        <div
          data-stage-anchor=""
          aria-hidden="true"
          className="pointer-events-none h-[clamp(8rem,calc(100svh-39rem),20rem)] md:absolute md:inset-y-0 md:right-0 md:left-[42%] md:h-auto"
        />
        <div className="page-gutter relative pb-10 md:py-14">
          <h1 className="over-field max-w-[13ch] text-[clamp(2.75rem,8vw,7rem)] leading-[0.96]">
            I build LLM systems, then test what they claim.
          </h1>
          {/* From md up the field starts 42% across, so this stops there. */}
          <p className="over-field mt-6 max-w-[46ch] text-lg text-ink/80 md:mt-8 md:max-w-[min(46ch,42%)]">
            I’m {profile.name}, an applied AI engineer in {profile.location}. I work on
            evaluated LLM systems, multi-agent workflows and the full-stack products around
            them.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3 md:mt-9 md:gap-4">
            <Link
              href="/systems"
              data-magnetic=""
              className="press flex min-h-12 items-center bg-accent px-5 font-semibold text-void hover:bg-ink md:px-6"
            >
              See the projects
            </Link>
            <a
              href={profile.cvPath}
              download={CV_FILENAME}
              data-magnetic=""
              className="press flex min-h-12 items-center border border-white/35 bg-void px-5 font-semibold hover:border-accent md:px-6"
            >
              Download CV
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="text-link over-field flex min-h-12 items-center px-2 max-md:hidden"
            >
              Email Adil
            </a>
          </div>
          <p className="over-field mt-5 flex max-w-[60ch] gap-3 text-sm md:mt-6 md:text-base">
            <span aria-hidden="true" className="mt-[0.55em] size-2 shrink-0 bg-accent" />
            {profile.availability}
          </p>
        </div>
      </section>

      <section className="page-gutter pt-6 md:pt-4" aria-labelledby="results-heading">
        <h2 id="results-heading" className="over-field mb-8 text-3xl md:mb-10 md:text-5xl">
          Four projects, and what I can prove about each
        </h2>
        <SystemList headingLevel="h3" />
      </section>

      <PipelineSection />
    </HomeChoreography>
  );
}
