import type { Metadata } from "next";
import Link from "next/link";
import { ShaderLab } from "@/components/canvas/ShaderLab";
import { pipelineStages, systems } from "@/data/systems";

export const metadata: Metadata = {
  title: "My approach",
  description:
    "How retrieval, agent orchestration and fine-tuning fit together across Adil Shafique's projects.",
};

export default function PipelinePage() {
  return (
    <div className="over-field page-gutter pt-16 md:pt-24">
      <h1 className="max-w-[14ch] text-5xl md:text-7xl">From a question to a checked answer</h1>
      <p className="mt-6 max-w-[58ch] text-lg text-ink/80">
        Most of my work falls into three stages. Each one below links to the projects where I
        built it, and the particle field changes shape to match.
      </p>

      <div className="mt-16 grid grid-cols-1 gap-x-16 gap-y-16 lg:grid-cols-2">
        <div className="lg:col-start-2 lg:row-start-1">
          <ShaderLab />
        </div>
        <ol className="lg:col-start-1 lg:row-start-1">
          {pipelineStages.map((stage, index) => (
            <li
              key={stage.state}
              data-pipeline-stage={stage.state}
              className="flex flex-col justify-center border-t border-hairline py-14 lg:min-h-[85svh] lg:py-20"
            >
              <p className="telemetry text-muted">
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")} / </span>
                {stage.state}, {stage.shape}
              </p>
              <h2 className="mt-4 text-4xl md:text-5xl">{stage.name}</h2>
              <p className="mt-5 text-xl">{stage.summary}</p>
              <p className="mt-4 max-w-[56ch] text-ink/80">{stage.body}</p>
              <p className="mt-6 max-w-[56ch] font-mono text-sm text-muted">
                {stage.tools.join(", ")}
              </p>
              <ul className="mt-6">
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
      </div>
    </div>
  );
}
