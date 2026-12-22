import Link from "next/link";
import { pipelineStages, systems } from "@/data/systems";

/**
 * The three stages of the work. The particle field behind them changes shape as
 * they scroll past; HomeChoreography reads the data attributes to drive it.
 */
export function PipelineSection() {
  return (
    <section
      data-stage-pipeline=""
      aria-labelledby="stages-heading"
      className="page-gutter mt-24 md:mt-32"
    >
      <h2 id="stages-heading" className="over-field max-w-[18ch] text-4xl md:text-5xl">
        Three stages I work across
      </h2>
      <ol className="mt-10 md:mt-0">
        {pipelineStages.map((stage, index) => (
          <li
            key={stage.state}
            data-stage-panel=""
            className="over-field flex flex-col border-t border-hairline py-14 md:min-h-[calc(100svh-var(--hud-top)-var(--hud-bottom))] md:w-[42%] md:justify-center md:border-0"
          >
            <p className="telemetry text-ink/80">
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")} / </span>
              {stage.state}, {stage.shape}
            </p>
            <h3 className="mt-4 text-4xl md:text-5xl">{stage.name}</h3>
            <p className="mt-5 max-w-[34ch] text-xl">{stage.summary}</p>
            <ul className="mt-4">
              {systems
                .filter((system) => system.stage === stage.state)
                .map((system) => (
                  <li key={system.id}>
                    <Link
                      href={`/systems/${system.slug}`}
                      className="text-link inline-flex min-h-11 items-center"
                    >
                      {system.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
