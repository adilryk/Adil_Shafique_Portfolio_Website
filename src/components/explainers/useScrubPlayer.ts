"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { prefersReducedMotion, useInView, type Player } from "./useStepPlayer";

interface ScrubPlayer extends Player {
  readonly inputRef: RefObject<HTMLInputElement | null>;
  /** Shows a point on the timeline, 0 to 1, and stops playback. */
  readonly scrub: (progress: number) => void;
}

interface ScrubPlayerOptions {
  /** Where each step ends on the timeline, rising to 1. Must be a stable array. */
  readonly stepEnds: readonly number[];
  readonly durationMs: number;
  /** Paints one point on the timeline straight to the DOM. Must be stable. */
  readonly draw: (progress: number) => void;
}

/**
 * A continuous version of the step player. Frames go straight to the DOM, and
 * React renders only when playback crosses into another step.
 */
export function useScrubPlayer({ stepEnds, durationMs, draw }: ScrubPlayerOptions): ScrubPlayer {
  const containerRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const progressRef = useRef(0);
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const show = useCallback(
    (progress: number) => {
      progressRef.current = progress;
      draw(progress);
      if (inputRef.current) inputRef.current.value = String(progress);
      setStep(stepEnds.findIndex((end) => progress <= end));
    },
    [draw, stepEnds],
  );

  const autoplay = useCallback(() => {
    if (!prefersReducedMotion()) setIsPlaying(true);
  }, []);
  const inView = useInView(containerRef, autoplay);

  useEffect(() => {
    if (!isPlaying || !inView) return;
    let last: number | null = null;
    let frame = requestAnimationFrame(function tick(now) {
      const elapsed = last === null ? 0 : Math.min(now - last, 100);
      last = now;
      const progress = Math.min(1, progressRef.current + elapsed / durationMs);
      show(progress);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else setIsPlaying(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying, inView, durationMs, show]);

  const scrub = useCallback(
    (progress: number) => {
      setIsPlaying(false);
      show(progress);
    },
    [show],
  );

  const toggle = useCallback(() => {
    if (!isPlaying && progressRef.current >= 1) show(0);
    setIsPlaying(!isPlaying);
  }, [isPlaying, show]);

  const goTo = useCallback((next: number) => scrub(stepEnds[next]), [scrub, stepEnds]);

  const restart = useCallback(() => {
    const isReduced = prefersReducedMotion();
    show(isReduced ? 1 : 0);
    setIsPlaying(!isReduced);
  }, [show]);

  return { containerRef, inputRef, step, isPlaying, toggle, goTo, restart, scrub };
}
