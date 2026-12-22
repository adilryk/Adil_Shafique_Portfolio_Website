"use client";

import { useCallback, useEffect, useId, useRef, useState, type RefObject } from "react";
import { gsap } from "@/components/providers/gsap";
import { useTheme } from "@/components/providers/ThemeProvider";
import { pipelineStages } from "@/data/systems";
import { AdaptiveCanvasWrapper, MORPH_VALUE } from "./AdaptiveCanvasWrapper";
import type { StageInfo } from "./NeuralStage";
import { useGpuMissing, useRenderTier } from "./renderTier";
import { DEFAULT_STAGE_VALUES, StageControls } from "./StageControls";

/** Pipeline sections carry this attribute so the stage can follow the scroll. */
const SECTION_SELECTOR = "[data-pipeline-stage]";
const DESKTOP_QUERY = "(min-width: 64rem)";

const nearestStage = (morph: number) => pipelineStages[Math.round(morph)];

interface SliderProps {
  readonly label: string;
  readonly hint: string;
  readonly max: number;
  readonly defaultValue: number;
  readonly disabled: boolean;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly describe?: (value: number) => string;
  readonly onValue: (value: number) => void;
}

/** Shows a value on the slider and its readout without a React render. */
function showValue(input: HTMLInputElement, value: number, describe?: (value: number) => string) {
  const text = value.toFixed(2);
  input.value = String(value);
  input.setAttribute("aria-valuetext", describe ? `${text}, ${describe(value)}` : text);
  const output = input.parentElement?.querySelector("output");
  if (output) output.textContent = text;
}

/** Uncontrolled on purpose: dragging writes to the uniform and the DOM only. */
function Slider({
  label,
  hint,
  max,
  defaultValue,
  disabled,
  inputRef,
  describe,
  onValue,
}: SliderProps) {
  const id = useId();
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4">
      <label htmlFor={id} className="text-sm font-semibold">
        {label} <span className="font-normal text-muted">{hint}</span>
      </label>
      <output htmlFor={id} className="telemetry tabular-nums">
        {defaultValue.toFixed(2)}
      </output>
      <input
        ref={inputRef}
        id={id}
        type="range"
        min={0}
        max={max}
        step={0.01}
        defaultValue={defaultValue}
        disabled={disabled}
        onInput={(event) => {
          const input = event.currentTarget;
          showValue(input, input.valueAsNumber, describe);
          onValue(input.valueAsNumber);
        }}
        className="lab-slider col-span-2"
      />
    </div>
  );
}

export function ShaderLab() {
  const tier = useRenderTier();
  const gpuMissing = useGpuMissing();
  const { motion, setMotion } = useTheme();
  const [controls] = useState(() => new StageControls());
  const [info, setInfo] = useState<StageInfo | null>(null);
  const morphRef = useRef<HTMLInputElement>(null);
  const dispersionRef = useRef<HTMLInputElement>(null);
  const rotationRef = useRef<HTMLInputElement>(null);
  const isStatic = tier === "static";

  const describeMorph = useCallback((morph: number) => `nearest ${nearestStage(morph).state}`, []);

  // Joins the end of GSAP's clock, after Lenis has scrolled. The other way around,
  // moving the slider would make the browser lay the page out twice in one frame.
  useEffect(() => {
    let isQueued = false;
    const write = () => {
      isQueued = false;
      if (morphRef.current) showValue(morphRef.current, controls.morph, describeMorph);
    };
    return controls.watchMorph(() => {
      if (isQueued) return;
      isQueued = true;
      gsap.ticker.add(write, true);
    });
  }, [controls, describeMorph]);

  // Beside the text, the stage follows the section in the middle of the screen.
  // Stacked on a phone it has scrolled away by then, so it stays as it was left.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!window.matchMedia(DESKTOP_QUERY).matches) return;
        for (const entry of entries) {
          const stage = pipelineStages.find(
            ({ state }) => state === (entry.target as HTMLElement).dataset.pipelineStage,
          );
          if (entry.isIntersecting && stage) controls.easeMorph(MORPH_VALUE[stage.state]);
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    document.querySelectorAll(SECTION_SELECTOR).forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [controls]);

  const reset = () => {
    const { morph, dispersion, rotationSpeed } = DEFAULT_STAGE_VALUES;
    controls.easeMorph(morph);
    controls.setDispersion(dispersion);
    controls.setRotationSpeed(rotationSpeed);
    if (dispersionRef.current) showValue(dispersionRef.current, dispersion);
    if (rotationRef.current) showValue(rotationRef.current, rotationSpeed);
  };

  return (
    <section
      aria-labelledby="shader-lab-heading"
      className="flex flex-col border border-hairline lg:sticky lg:top-[calc(var(--hud-top)+1.5rem)] lg:h-[calc(100svh-var(--hud-top)-var(--hud-bottom)-3rem)] lg:max-h-[52rem] print:hidden"
    >
      <AdaptiveCanvasWrapper
        state="LATTICE"
        controls={controls}
        onReady={setInfo}
        className="relative h-80 md:h-96 lg:h-auto lg:min-h-0 lg:flex-1"
      />

      <div className="border-t border-hairline p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="shader-lab-heading" className="text-xl">
            Shader Lab
          </h2>
          {/* Holds its space until the GPU is ready, so the controls never move. */}
          {motion === "full" && !gpuMissing && (
            <p className={`telemetry text-muted ${info ? "" : "invisible"}`}>
              {info?.backend ?? "WebGPU"}{" "}
              <span className="ml-3">
                {(info?.particleCount ?? 8000).toLocaleString("en-US")} particles
              </span>
            </p>
          )}
        </div>

        {gpuMissing && (
          <p className="mt-3 text-sm text-ink/80">
            The 3D field is off because this browser has no graphics acceleration available. Turn
            on hardware acceleration in its settings, then reload the page.
          </p>
        )}
        {motion === "reduced" && !gpuMissing && (
          <p className="mt-3 text-sm text-ink/80">
            The 3D field is off because motion is reduced.{" "}
            <button type="button" onClick={() => setMotion("full")} className="text-link">
              Turn motion on
            </button>
          </p>
        )}

        <fieldset disabled={isStatic} className="mt-5 grid gap-5 disabled:opacity-45">
          <legend className="sr-only">Particle field</legend>
          <div>
            <Slider
              label="Morph"
              hint="blends the three states"
              max={2}
              defaultValue={DEFAULT_STAGE_VALUES.morph}
              disabled={isStatic}
              inputRef={morphRef}
              describe={describeMorph}
              onValue={(value) => controls.setMorph(value)}
            />
            <div className="mt-1 grid grid-cols-3">
              {pipelineStages.map((stage) => (
                <button
                  key={stage.state}
                  type="button"
                  onClick={() => controls.easeMorph(MORPH_VALUE[stage.state])}
                  className="telemetry min-h-11 text-muted first:text-left last:text-right enabled:hover:text-accent md:min-h-8"
                >
                  {stage.state}
                </button>
              ))}
            </div>
          </div>
          <Slider
            label="Dispersion"
            hint="scatters the particles"
            max={1}
            defaultValue={DEFAULT_STAGE_VALUES.dispersion}
            disabled={isStatic}
            inputRef={dispersionRef}
            onValue={(value) => controls.setDispersion(value)}
          />
          <Slider
            label="Rotation speed"
            hint="radians per second"
            max={2}
            defaultValue={DEFAULT_STAGE_VALUES.rotationSpeed}
            disabled={isStatic}
            inputRef={rotationRef}
            onValue={(value) => controls.setRotationSpeed(value)}
          />
          <button
            type="button"
            onClick={reset}
            className="min-h-11 justify-self-start border border-white/25 px-4 text-sm font-semibold enabled:hover:border-accent md:min-h-9"
          >
            Reset
          </button>
        </fieldset>
      </div>
    </section>
  );
}
