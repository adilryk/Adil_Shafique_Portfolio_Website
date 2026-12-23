"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

export interface Player {
  readonly containerRef: RefObject<HTMLElement | null>;
  readonly step: number;
  readonly isPlaying: boolean;
  /** Pauses, resumes, or replays from the start when already at the end. */
  readonly toggle: () => void;
  /** Plays from the start. With reduced motion it shows the result at once. */
  readonly restart: () => void;
}

interface StepPlayer extends Player {
  /** Shows one step and stops playback. */
  readonly goTo: (step: number) => void;
}

interface StepPlayerOptions {
  readonly stepCount: number;
  readonly stepMs?: number;
  /** Playback ends here. Defaults to the last step. */
  readonly stopAt?: number;
  /** Step shown before anything is played. It plays by itself only from the first. */
  readonly startAt?: number;
}

export const prefersReducedMotion = () =>
  document.documentElement.dataset.motion === "reduced";

function subscribeVisibility(listener: () => void) {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

/**
 * Tracks whether the explainer is on screen in a visible tab, and calls
 * `onFirstView` once when it first arrives. Playback waits while it is not.
 */
export function useInView(
  containerRef: RefObject<HTMLElement | null>,
  onFirstView: () => void,
): boolean {
  const [inView, setInView] = useState(false);
  const wasSeen = useRef(false);
  const isTabVisible = useSyncExternalStore(
    subscribeVisibility,
    () => !document.hidden,
    () => true,
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.at(-1)?.isIntersecting ?? false;
        setInView(isVisible);
        if (isVisible && !wasSeen.current) {
          wasSeen.current = true;
          onFirstView();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, onFirstView]);

  return inView && isTabVisible;
}

/** Plays a list of steps once, when first seen, then leaves control to the reader. */
export function useStepPlayer({
  stepCount,
  stepMs = 2400,
  stopAt = stepCount - 1,
  startAt = 0,
}: StepPlayerOptions): StepPlayer {
  const containerRef = useRef<HTMLElement>(null);
  const [step, setStep] = useState(startAt);
  const [isPlaying, setIsPlaying] = useState(false);

  const autoplay = useCallback(() => {
    if (startAt === 0 && !prefersReducedMotion()) setIsPlaying(true);
  }, [startAt]);
  const inView = useInView(containerRef, autoplay);

  useEffect(() => {
    if (!isPlaying || !inView) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(step + 1, stopAt);
      setStep(next);
      if (next === stopAt) setIsPlaying(false);
    }, stepMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, inView, step, stepMs, stopAt]);

  const toggle = useCallback(() => {
    if (!isPlaying && step >= stopAt) setStep(0);
    setIsPlaying(!isPlaying);
  }, [isPlaying, step, stopAt]);

  const goTo = useCallback((next: number) => {
    setIsPlaying(false);
    setStep(next);
  }, []);

  const restart = useCallback(() => {
    const isReduced = prefersReducedMotion();
    setStep(isReduced ? stopAt : 0);
    setIsPlaying(!isReduced);
  }, [stopAt]);

  return { containerRef, step, isPlaying, toggle, goTo, restart };
}
