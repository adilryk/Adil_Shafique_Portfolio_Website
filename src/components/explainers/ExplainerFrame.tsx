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
  /** Playback ends at this step. */
  readonly lastStep: number;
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

/** The stage and the play button shared by every explainer. */
export function ExplainerFrame({
  system,
  player,
  lastStep,
  note,
  children,
}: ExplainerFrameProps) {
  const { containerRef, step, isPlaying, toggle } = player;
  useStageAccent(containerRef, step);
  const playLabel = isPlaying ? "Pause" : step === 0 ? "Play" : step >= lastStep ? "Replay" : "Resume";

  return (
    <section
      ref={containerRef}
      aria-label={`${system.name} demo`}
      data-explainer={system.slug}
      data-glow=""
      className="glow-card"
    >
      <div className="glow-card-face glow-card-clear">
        <div className="p-5 md:p-8">{children}</div>

        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-hairline px-5 py-4 md:px-8">
          <button
            type="button"
            onClick={toggle}
            className="min-h-11 min-w-24 border border-white/25 px-4 text-sm font-semibold hover:border-accent"
          >
            {playLabel}
          </button>
          <p className="max-w-[60ch] text-sm text-muted">{note}</p>
        </div>
      </div>
    </section>
  );
}
