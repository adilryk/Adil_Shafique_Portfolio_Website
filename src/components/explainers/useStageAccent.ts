"use client";

import { useEffect, useRef, type RefObject } from "react";
import { stage } from "@/components/canvas/StageDirector";

/**
 * Joins an explainer to the particle field behind the page. While it is on
 * screen, the particles behind it glow in the accent color. Each new step sends
 * a ripple out from its marker.
 */
export function useStageAccent(containerRef: RefObject<HTMLElement | null>, step: number) {
  const isVisibleRef = useRef(false);
  const lastStepRef = useRef(step);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const track = () => {
      if (isVisibleRef.current) stage.setFocus(container.getBoundingClientRect());
    };
    const observer = new IntersectionObserver((entries) => {
      isVisibleRef.current = entries.at(-1)?.isIntersecting ?? false;
      if (isVisibleRef.current) track();
      else stage.setFocus(null);
    });
    observer.observe(container);
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("resize", track);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", track);
      window.removeEventListener("resize", track);
      stage.setFocus(null);
    };
  }, [containerRef]);

  useEffect(() => {
    if (lastStepRef.current === step) return;
    lastStepRef.current = step;
    const marker = containerRef.current?.querySelector('[aria-current="step"]');
    if (!marker || !isVisibleRef.current) return;
    const { left, top } = marker.getBoundingClientRect();
    stage.ripple({ clientX: left + 6, clientY: top + 22 });
  }, [containerRef, step]);
}
