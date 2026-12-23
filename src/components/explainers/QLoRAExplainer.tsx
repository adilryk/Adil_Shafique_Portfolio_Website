"use client";

import { useCallback, useId, useMemo, useRef } from "react";
import { ExplainerFrame, reveal, type ExplainerProps } from "./ExplainerFrame";
import { useScrubPlayer } from "./useScrubPlayer";

/** Timeline positions where each of the five steps is complete. */
const STEP_ENDS = [0, 0.25, 0.8, 0.97, 1] as const;
const [START, QUANTIZED, TRAINED, TESTED] = STEP_ENDS;
/** Read out by the slider. */
const STEP_NAMES = ["Start", "Weights snapped to levels", "Adapter trained", "Unseen items tested", "Finished"] as const;
const DURATION_MS = 13_000;

const LEVELS = 16; // 4 bits
const WEIGHT_COUNT = 44;
const MATRIX_SIZE = 8;
const ADAPTER_WIDTH = 2;

const PLOT_WIDTH = 320;
const PLOT_HEIGHT = 150;

/** Repeatable values in [0, 1), so server and browser draw the same picture. */
function randomSeries(length: number, seed: number): readonly number[] {
  let state = seed;
  return Array.from({ length }, () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  });
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const phase = (progress: number, from: number, to: number) =>
  clamp((progress - from) / (to - from));

/** Averaging two series gathers the weights around the middle, as in a real layer. */
const WEIGHTS = randomSeries(WEIGHT_COUNT, 11).map(
  (value, index) => (value + randomSeries(WEIGHT_COUNT, 47)[index]) / 2,
);
const snapToLevel = (value: number) => Math.round(value * (LEVELS - 1)) / (LEVELS - 1);
const weightX = (index: number) => 8 + (index / (WEIGHT_COUNT - 1)) * (PLOT_WIDTH - 16);
const weightY = (value: number) => PLOT_HEIGHT - 8 - value * (PLOT_HEIGHT - 16);

const ADAPTER_TARGETS = randomSeries(MATRIX_SIZE * ADAPTER_WIDTH * 2, 83).map(
  (value) => 0.35 + value * 0.65,
);
const UNTRAINED_OPACITY = 0.12;

/** A generic falling curve. Its shape is not a training log. */
const curveY = (x: number) => 14 + 112 * ((1 - 1 / (1 + 7 * x)) / 0.875);
const curveX = (x: number) => 8 + x * (PLOT_WIDTH - 20);
const CURVE_PATH = Array.from({ length: 61 }, (_, index) => index / 60)
  .map((x, index) => `${index === 0 ? "M" : "L"}${curveX(x).toFixed(1)} ${curveY(x).toFixed(1)}`)
  .join("");

const CELL = 14;
const cells = (count: number) => Array.from({ length: count }, (_, index) => index);

export function QLoRAExplainer({ system }: ExplainerProps) {
  const [averageError, testItems, trainingItems] = system.metrics;
  const testCount = Number(testItems.value.replace(/,/g, ""));
  const trainingCount = Number(trainingItems.value.replace(/,/g, ""));

  const weightsRef = useRef<SVGGElement>(null);
  const adapterRef = useRef<SVGGElement>(null);
  const curveWindowRef = useRef<SVGRectElement>(null);
  const curveMarkerRef = useRef<SVGCircleElement>(null);
  const testRef = useRef<SVGGElement>(null);
  const trainedRef = useRef<HTMLSpanElement>(null);
  const testedRef = useRef<HTMLSpanElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const sliderId = useId();
  const curveClipId = useId();

  const formatCount = useMemo(() => new Intl.NumberFormat("en-US").format, []);

  const draw = useCallback(
    (progress: number) => {
      const quantizing = phase(progress, START, QUANTIZED);
      Array.from(weightsRef.current?.children ?? []).forEach((dot, index) => {
        const own = clamp(quantizing * 1.6 - (index / WEIGHT_COUNT) * 0.6);
        const value = WEIGHTS[index] + (snapToLevel(WEIGHTS[index]) - WEIGHTS[index]) * own;
        dot.setAttribute("transform", `translate(${weightX(index)} ${weightY(value)})`);
      });

      const training = phase(progress, QUANTIZED, TRAINED);
      Array.from(adapterRef.current?.children ?? []).forEach((cell, index) => {
        const opacity = UNTRAINED_OPACITY + (ADAPTER_TARGETS[index] - UNTRAINED_OPACITY) * training;
        cell.setAttribute("opacity", opacity.toFixed(3));
      });
      curveWindowRef.current?.setAttribute("width", curveX(training).toFixed(1));
      curveMarkerRef.current?.setAttribute(
        "transform",
        `translate(${curveX(training)} ${curveY(training)})`,
      );
      if (trainedRef.current) {
        trainedRef.current.textContent = formatCount(Math.round(training * trainingCount));
      }

      const tested = Math.round(phase(progress, TRAINED, TESTED) * testCount);
      Array.from(testRef.current?.children ?? []).forEach((dot, index) => {
        dot.setAttribute("opacity", index < tested ? "1" : "0.2");
      });
      if (testedRef.current) testedRef.current.textContent = formatCount(tested);
      if (resultRef.current) {
        // An average exists only once every item has been tested.
        const isDone = tested === testCount;
        resultRef.current.style.opacity = isDone ? "1" : "0";
        resultRef.current.style.visibility = isDone ? "visible" : "hidden";
      }
    },
    [formatCount, testCount, trainingCount],
  );

  const player = useScrubPlayer({ stepEnds: STEP_ENDS, durationMs: DURATION_MS, draw });
  const { step, inputRef, scrub } = player;
  const adapterLength = MATRIX_SIZE * ADAPTER_WIDTH;

  return (
    <ExplainerFrame
      system={system}
      player={player}
      lastStep={STEP_ENDS.length - 1}
      note={`The weights and the shape of the curve are illustrative. The item counts and the ${averageError.value} average error are the project's real figures.`}
    >
      <div>
        <label htmlFor={sliderId} className="text-sm font-semibold">
          Drag through the run
        </label>
        <input
          ref={inputRef}
          id={sliderId}
          type="range"
          min={0}
          max={1}
          step={0.005}
          defaultValue={0}
          aria-valuetext={STEP_NAMES[step]}
          onInput={(event) => scrub(event.currentTarget.valueAsNumber)}
          className="lab-slider"
        />
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-10 md:grid-cols-2">
        <div>
          <h3 className="text-lg tracking-[-0.02em]">Weights snap to {LEVELS} levels</h3>
          <p className="mt-1 text-sm text-muted">
            Four bits can hold {LEVELS} values, so each weight moves to the nearest one.
          </p>
          <svg
            viewBox={`0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}`}
            role="img"
            aria-label="Dots for individual weights, sliding onto 16 horizontal lines."
            className="mt-4 w-full"
          >
            {cells(LEVELS).map((level) => (
              <path
                key={level}
                d={`M0 ${weightY(level / (LEVELS - 1))}H${PLOT_WIDTH}`}
                className="stroke-white/12"
              />
            ))}
            <g ref={weightsRef} className="fill-accent">
              {WEIGHTS.map((value, index) => (
                <circle
                  key={index}
                  r="3"
                  transform={`translate(${weightX(index)} ${weightY(value)})`}
                />
              ))}
            </g>
          </svg>
        </div>

        <div>
          <h3 className="text-lg tracking-[-0.02em]">Only the adapter learns</h3>
          <p className="mt-1 text-sm text-muted">
            The large gray block stays frozen. The two thin strips are the LoRA weights.
          </p>
          <svg
            viewBox={`0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}`}
            role="img"
            aria-label="A frozen square matrix beside two thin adapter matrices that brighten during training."
            className="mt-4 w-full"
          >
            <g className="fill-white/20">
              {cells(MATRIX_SIZE ** 2).map((index) => (
                <rect
                  key={index}
                  x={16 + (index % MATRIX_SIZE) * CELL}
                  y={19 + Math.floor(index / MATRIX_SIZE) * CELL}
                  width={CELL - 2}
                  height={CELL - 2}
                />
              ))}
            </g>
            <path d="M140 74h12M146 68v12" className="stroke-muted stroke-2" />
            <g ref={adapterRef} className="fill-accent">
              {cells(adapterLength * 2).map((index) => {
                const isTall = index < adapterLength;
                const along = Math.floor((index % adapterLength) / ADAPTER_WIDTH);
                const across = index % ADAPTER_WIDTH;
                return (
                  <rect
                    key={index}
                    x={isTall ? 166 + across * CELL : 202 + along * CELL}
                    y={isTall ? 19 + along * CELL : 19 + across * CELL}
                    width={CELL - 2}
                    height={CELL - 2}
                    opacity={UNTRAINED_OPACITY}
                  />
                );
              })}
            </g>
          </svg>
        </div>

        <div>
          <h3 className="text-lg tracking-[-0.02em]">Error falls during training</h3>
          <p className="mt-1 text-sm text-muted">
            <span ref={trainedRef} className="text-ink tabular-nums">
              0
            </span>{" "}
            of {trainingItems.value} product descriptions seen
          </p>
          <svg
            viewBox={`0 0 ${PLOT_WIDTH} ${PLOT_HEIGHT}`}
            role="img"
            aria-label="An illustrative curve of error falling as training goes on."
            className="mt-4 w-full"
          >
            <path d={`M4 4V${PLOT_HEIGHT - 6}H${PLOT_WIDTH}`} className="fill-none stroke-white/25" />
            <clipPath id={curveClipId}>
              <rect ref={curveWindowRef} width={curveX(0)} height={PLOT_HEIGHT} />
            </clipPath>
            <path
              d={CURVE_PATH}
              clipPath={`url(#${curveClipId})`}
              className="fill-none stroke-accent stroke-2"
            />
            <circle
              ref={curveMarkerRef}
              r="4.5"
              transform={`translate(${curveX(0)} ${curveY(0)})`}
              className="fill-accent"
            />
          </svg>
        </div>

        <div>
          <h3 className="text-lg tracking-[-0.02em]">Then it meets unseen items</h3>
          <p className="mt-1 text-sm text-muted">
            <span ref={testedRef} className="text-ink tabular-nums">
              0
            </span>{" "}
            of {testItems.value} held-out items tested
          </p>
          <div className="mt-4 flex items-center gap-6">
            <svg viewBox="0 0 160 80" aria-hidden="true" className="w-1/2">
              <g ref={testRef} className="fill-accent">
                {cells(testCount).map((index) => (
                  <circle
                    key={index}
                    cx={4 + (index % 20) * 8}
                    cy={4 + Math.floor(index / 20) * 8}
                    r="2.5"
                    opacity="0.2"
                  />
                ))}
              </g>
            </svg>
            <div
              ref={resultRef}
              aria-live="polite"
              className="invisible w-1/2 opacity-0 transition-opacity duration-500 ease-out"
            >
              <p className="font-display text-4xl leading-none tracking-[-0.03em] tabular-nums lg:text-5xl">
                {averageError.value}
              </p>
              <p className="mt-2 text-sm text-muted">{averageError.label}</p>
            </div>
          </div>
          <p className={`mt-5 text-sm ${reveal(step >= 4)}`}>
            {system.hfUrl
              ? "The adapter is public on Hugging Face Hub."
              : "The adapter is stored on Hugging Face Hub, private for now."}
          </p>
        </div>
      </div>
    </ExplainerFrame>
  );
}
