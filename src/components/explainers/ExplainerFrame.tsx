"use client";

import type { ReactNode } from "react";
import type { System } from "@/data/systems";
import { useStageAccent } from "./useStageAccent";
import type { Player } from "./useStepPlayer";

export interface ExplainerProps {
  readonly system: System;
}

interface ExplainerFrameProps extends ExplainerProps {
  readonly player: Player;
  /** Highest step the reader may open. Later ones stay disabled. */
  readonly maxStep?: number;
  /** Says what is a sample here and what is a real result. */
  readonly note: string;
  readonly children: ReactNode;
}

/** Keeps its space while hidden, so revealing a part never moves the page. */
export function reveal(isShown: boolean): string {
  return `transition-[opacity,transform] duration-500 ease-out ${
    isShown ? "translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0"
  }`;
}

/** Selected and unselected looks for the option buttons inside an explainer. */
export function optionClass(isSelected: boolean): string {
  return `min-h-11 border px-3 py-2 text-left text-sm ${
    isSelected ? "border-accent text-ink" : "border-white/15 text-ink/75 hover:border-white/40"
  }`;
}

const controlClass =
  "min-h-11 border border-white/25 px-4 text-sm font-semibold enabled:hover:border-accent disabled:opacity-40";

/** The step rail, the stage and the playback controls shared by every explainer. */
export function ExplainerFrame({
  system,
  player,
  maxStep = system.flow.length - 1,
  note,
  children,
}: ExplainerFrameProps) {
  const { containerRef, step, isPlaying, toggle, goTo } = player;
  useStageAccent(containerRef, step);
  const { flow } = system;
  const current = flow[step];
  const playLabel = isPlaying ? "Pause" : step === 0 ? "Play" : step >= maxStep ? "Replay" : "Resume";

  return (
    <section
      ref={containerRef}
      aria-label={`${system.name} walkthrough`}
      data-explainer={system.slug}
      data-glow=""
      className="glow-card"
    >
      <div className="glow-card-face glow-card-clear">
        <div className="border-b border-hairline px-5 pt-4 pb-5 md:px-8">
          <ol
            className="grid"
            style={{ gridTemplateColumns: `repeat(${flow.length}, minmax(0, 1fr))` }}
          >
            {flow.map((entry, index) => (
              <li key={entry.name} className="relative">
                {index < flow.length - 1 && (
                  <span aria-hidden="true" className="absolute top-[21px] left-0 h-px w-full bg-white/15">
                    <span
                      className={`block size-full origin-left bg-accent transition-transform duration-500 ease-out ${
                        index < step ? "scale-x-100" : "scale-x-0"
                      }`}
                    />
                  </span>
                )}
                <button
                  type="button"
                  disabled={index > maxStep}
                  aria-current={index === step ? "step" : undefined}
                  onClick={() => goTo(index)}
                  className="group block w-full pr-4 text-left"
                >
                  <span aria-hidden="true" className="flex h-11 items-center">
                    <span
                      className={`relative size-3 origin-left transition-transform duration-300 ${
                        index <= step ? "bg-accent" : "border border-muted bg-void"
                      } ${index === step ? "scale-150" : ""}`}
                    />
                  </span>
                  <span
                    className={`font-display font-medium tracking-[-0.02em] max-lg:sr-only ${
                      index === step ? "text-ink" : "text-ink/70 group-enabled:group-hover:text-ink"
                    }`}
                  >
                    {entry.name}
                  </span>
                  <span className="mt-1 block text-sm text-muted max-lg:sr-only">{entry.detail}</span>
                </button>
              </li>
            ))}
          </ol>
          <p aria-live={isPlaying ? "off" : "polite"} className="mt-1 lg:sr-only">
            <span className="sr-only">
              Step {step + 1} of {flow.length}:{" "}
            </span>
            <span className="font-display font-medium">{current.name}</span>
            <span className="block text-sm text-muted">{current.detail}</span>
          </p>
        </div>

        <div className="p-5 md:p-8">{children}</div>

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-hairline px-5 py-4 md:px-8">
          <div className="flex gap-2">
            <button type="button" onClick={toggle} className={`${controlClass} min-w-24`}>
              {playLabel}
            </button>
            <button
              type="button"
              disabled={step === 0}
              onClick={() => goTo(step - 1)}
              className={controlClass}
            >
              Back
            </button>
            <button
              type="button"
              disabled={step >= maxStep}
              onClick={() => goTo(step + 1)}
              className={controlClass}
            >
              Next
            </button>
          </div>
          <p className="max-w-[60ch] text-sm text-muted">{note}</p>
        </div>
      </div>
    </section>
  );
}
