"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { StageState } from "@/data/systems";
import type { StageInfo } from "./NeuralStage";
import { reportGpuFailure, useRenderTier } from "./renderTier";
import { StageControls } from "./StageControls";

const NeuralStage = dynamic(() => import("./NeuralStage").then((module) => module.NeuralStage), {
  ssr: false,
});

export const MORPH_VALUE: Readonly<Record<StageState, number>> = {
  LATTICE: 0,
  CLUSTERS: 1,
  CORE: 2,
};

interface AdaptiveCanvasWrapperProps {
  /** Morph state to show. Changing it eases the field across. */
  readonly state: StageState;
  /** Pass these to drive the shader from outside, as the Shader Lab does. */
  readonly controls?: StageControls;
  readonly onReady?: (info: StageInfo) => void;
  /** Must set a position (relative, absolute, sticky) for the canvas to fill. */
  readonly className?: string;
}

/**
 * Picks a tier before any Three.js code loads. The radial grid is always in the
 * markup: it is the final fallback, and what shows until the first GPU frame.
 */
export function AdaptiveCanvasWrapper({
  state,
  controls,
  onReady,
  className = "relative",
}: AdaptiveCanvasWrapperProps) {
  const tier = useRenderTier();
  const [ownControls] = useState(() => new StageControls({ morph: MORPH_VALUE[state] }));
  const activeControls = controls ?? ownControls;

  useEffect(() => {
    ownControls.easeMorph(MORPH_VALUE[state]);
  }, [ownControls, state]);

  return (
    <div
      aria-hidden="true"
      data-render-tier={tier}
      className={`overflow-hidden bg-void print:hidden ${className}`}
    >
      <div className="radial-grid size-full" />
      {tier !== "static" && (
        <NeuralStage
          key={tier}
          tier={tier}
          controls={activeControls}
          onReady={onReady}
          onFailure={reportGpuFailure}
        />
      )}
    </div>
  );
}
