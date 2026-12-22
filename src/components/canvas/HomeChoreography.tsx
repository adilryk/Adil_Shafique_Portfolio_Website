"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, startScrollTrigger, useGSAP } from "@/components/providers/gsap";
import { useTheme } from "@/components/providers/ThemeProvider";
import { MORPH_VALUE, stage, type Frame } from "./StageDirector";

const WIDE_QUERY = "(min-width: 48rem)";

/** Brightness behind the project cards, and behind text that covers the field. */
const AMBIENT_INTENSITY = { wide: 0.4, narrow: 0.3 } as const;
const PHONE_PIPELINE_INTENSITY = 0.36;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

const mixFrames = (from: Frame, to: Frame, amount: number): Frame => ({
  left: mix(from.left, to.left, amount),
  top: mix(from.top, to.top, amount),
  width: mix(from.width, to.width, amount),
  height: mix(from.height, to.height, amount),
});

/**
 * Ties the particle field to the scroll position on the home page. It fills the
 * space beside the headline, dims and spreads out behind the projects, then
 * returns to full strength and runs through its three shapes with the stages.
 */
export function HomeChoreography({ children }: { children: ReactNode }) {
  const { motion } = useTheme();
  const rootRef = useRef<HTMLDivElement>(null);

  // Declared first, so ScrollTrigger is on before the trigger below exists.
  useLayoutEffect(() => {
    if (motion === "full") return startScrollTrigger();
  }, [motion]);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root || motion === "reduced") return;
      const [hero] = gsap.utils.toArray<HTMLElement>("[data-stage-hero]");
      const [anchor] = gsap.utils.toArray<HTMLElement>("[data-stage-anchor]");
      const [pipeline] = gsap.utils.toArray<HTMLElement>("[data-stage-pipeline]");
      const panels = gsap.utils.toArray<HTMLElement>("[data-stage-panel]");
      const layer = stage.addLayer({ followsScroll: true });

      const follow = () => {
        const width = document.documentElement.clientWidth;
        const height = window.innerHeight;
        const isWide = window.matchMedia(WIDE_QUERY).matches;
        const ambient = isWide ? AMBIENT_INTENSITY.wide : AMBIENT_INTENSITY.narrow;
        const middle = height / 2;
        const centerOf = (element: HTMLElement) => {
          const box = element.getBoundingClientRect();
          return box.top + box.height / 2;
        };

        const heroBox = hero.getBoundingClientRect();
        const leaving = smooth(clamp((window.scrollY / heroBox.height) * 1.25));
        const entering = smooth(clamp((height - pipeline.getBoundingClientRect().top) / height));

        const wholeScreen: Frame = { left: 0, top: 0, width, height };
        const beside: Frame = isWide
          ? { left: width * 0.42, top: 0, width: width * 0.58, height }
          : wholeScreen;
        const [first, last] = [centerOf(panels[0]), centerOf(panels[panels.length - 1])];
        const travel = clamp((middle - first) / (last - first)) * MORPH_VALUE.CORE;
        const morph = Math.floor(travel) + smooth(travel % 1);

        layer.set(
          entering > 0
            ? {
                morph,
                frame: mixFrames(wholeScreen, beside, entering),
                intensity: mix(ambient, isWide ? 1 : PHONE_PIPELINE_INTENSITY, entering),
              }
            : {
                morph: MORPH_VALUE.LATTICE,
                frame: mixFrames(anchor.getBoundingClientRect(), wholeScreen, leaving),
                intensity: mix(1, ambient, leaving),
              },
        );
      };

      follow();
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: follow, onRefresh: follow });
      return () => layer.remove();
    },
    { scope: rootRef, dependencies: [motion], revertOnUpdate: true },
  );

  return <div ref={rootRef}>{children}</div>;
}
