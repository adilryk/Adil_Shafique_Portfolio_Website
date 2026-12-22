"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { gsap } from "@/components/providers/gsap";
import { useTheme } from "@/components/providers/ThemeProvider";
import { pipelineStages } from "@/data/systems";
import { useGpuMissing, useRenderTier } from "./renderTier";
import { HOME_SCENE, MORPH_VALUE, stage as siteStage, type StageLayer } from "./StageDirector";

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
  const info = useSyncExternalStore(siteStage.subscribeInfo, () => siteStage.info, () => null);
  const windowRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<StageLayer | null>(null);
  const morphRef = useRef<HTMLInputElement>(null);
  const dispersionRef = useRef<HTMLInputElement>(null);
  const rotationRef = useRef<HTMLInputElement>(null);
  const isStatic = tier === "static";

  // The panel is a window onto the field behind the page. While this page is
  // open the field is fitted to it, and the sliders below take over its shape.
  useLayoutEffect(() => {
    const panel = windowRef.current;
    if (!panel) return;
    const { morph, dispersion, rotationSpeed } = HOME_SCENE;
    const layer = siteStage.addLayer();
    layerRef.current = layer;
    const fit = () => layer.set({ frame: panel.getBoundingClientRect() });
    layer.set({ morph, dispersion, rotationSpeed, span: 0, intensity: 1, reactivity: 1, quiet: 0 });
    fit();

    const observer = new ResizeObserver(fit);
    observer.observe(panel);
    window.addEventListener("scroll", fit, { passive: true });
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
      layer.remove();
      layerRef.current = null;
    };
  }, []);

  const describeMorph = useCallback((morph: number) => `nearest ${nearestStage(morph).state}`, []);

  // Joins the end of GSAP's clock, after Lenis has scrolled. The other way around,
  // moving the slider would make the browser lay the page out twice in one frame.
  useEffect(() => {
    let isQueued = false;
    let latest = 0;
    const write = () => {
      isQueued = false;
      if (morphRef.current) showValue(morphRef.current, latest, describeMorph);
    };
    return siteStage.watchMorph((morph) => {
      latest = morph;
      if (isQueued) return;
      isQueued = true;
      gsap.ticker.add(write, true);
    });
  }, [describeMorph]);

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
          if (entry.isIntersecting && stage) {
            layerRef.current?.set({ morph: MORPH_VALUE[stage.state] });
          }
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    document.querySelectorAll(SECTION_SELECTOR).forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const reset = () => {
    const { morph, dispersion, rotationSpeed } = HOME_SCENE;
    layerRef.current?.set({ morph, dispersion, rotationSpeed });
    if (dispersionRef.current) showValue(dispersionRef.current, dispersion);
    if (rotationRef.current) showValue(rotationRef.current, rotationSpeed);
  };

  return (
    <section
      aria-labelledby="shader-lab-heading"
      className="flex flex-col border border-hairline lg:sticky lg:top-[calc(var(--hud-top)+1.5rem)] lg:h-[calc(100svh-var(--hud-top)-var(--hud-bottom)-3rem)] lg:max-h-[52rem] print:hidden"
    >
      {/* Left clear on purpose: the field shows through from behind the page. */}
      <div
        ref={windowRef}
        aria-hidden="true"
        className="relative h-80 md:h-96 lg:h-auto lg:min-h-0 lg:flex-1"
      />

      <div className="border-t border-hairline bg-void p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="shader-lab-heading" className="text-xl">
            Shader Lab: shape the particles
          </h2>
          {/* Holds its space until the GPU is ready, so the controls never move. */}
          {motion === "full" && !gpuMissing && (
            <p className={`telemetry text-muted ${info ? "" : "invisible"}`}>
              {info?.backend ?? "WebGL 2"}{" "}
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
            <button type="button" onClick={() => setMotion("full")} className="text-link tap-target">
              Turn motion on
            </button>
          </p>
        )}

        <fieldset disabled={isStatic} className="mt-5 grid gap-5 disabled:opacity-45">
          <legend className="sr-only">Particle field</legend>
          <div>
            <Slider
              label="Morph"
              hint="blends the three shapes"
              max={2}
              defaultValue={HOME_SCENE.morph}
              disabled={isStatic}
              inputRef={morphRef}
              describe={describeMorph}
              onValue={(morph) => layerRef.current?.jump({ morph })}
            />
            <div className="mt-1 grid grid-cols-3">
              {pipelineStages.map((stage) => (
                <button
                  key={stage.state}
                  type="button"
                  onClick={() => layerRef.current?.set({ morph: MORPH_VALUE[stage.state] })}
                  className="telemetry min-h-11 text-muted first:text-left last:text-right enabled:hover:text-accent md:min-h-8"
                >
                  {stage.state}
                  <span className="block tracking-normal normal-case">{stage.shape}</span>
                </button>
              ))}
            </div>
          </div>
          <Slider
            label="Dispersion"
            hint="scatters the particles"
            max={1}
            defaultValue={HOME_SCENE.dispersion}
            disabled={isStatic}
            inputRef={dispersionRef}
            onValue={(dispersion) => layerRef.current?.jump({ dispersion })}
          />
          <Slider
            label="Rotation speed"
            hint="radians per second"
            max={2}
            defaultValue={HOME_SCENE.rotationSpeed}
            disabled={isStatic}
            inputRef={rotationRef}
            onValue={(rotationSpeed) => layerRef.current?.jump({ rotationSpeed })}
          />
          <button
            type="button"
            onClick={reset}
            data-magnetic=""
            className="press min-h-11 justify-self-start border border-white/25 px-4 text-sm font-semibold enabled:hover:border-accent md:min-h-9"
          >
            Reset
          </button>
        </fieldset>
      </div>
    </section>
  );
}
