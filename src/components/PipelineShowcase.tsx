"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AdaptiveCanvasWrapper, MORPH_VALUE } from "@/components/canvas/AdaptiveCanvasWrapper";
import { StageControls } from "@/components/canvas/StageControls";
import { gsap, ScrollTrigger, startScrollTrigger, useGSAP } from "@/components/providers/gsap";
import { useTheme } from "@/components/providers/ThemeProvider";
import { pipelineStages, systems } from "@/data/systems";

/** Keep in step with the `pinned` variant in globals.css. */
const PINNED_QUERY = "(min-width: 48rem) and (pointer: fine)";
const UNPINNED_QUERY = "(max-width: 47.99rem), (pointer: coarse)";

/** Seconds the field takes to catch up with the scrollbar, keys or touch. */
const SCRUB_SECONDS = 0.3;

/**
 * The hero and the three pipeline stages share one particle field. On a desktop
 * the field stays put while the text scrolls, and each stage's shape is complete
 * when its text reaches the middle. On a phone nothing is pinned: the field sits
 * above the headline and runs through its shapes as it scrolls away.
 */
export function PipelineShowcase({ children }: { children: ReactNode }) {
  const { motion } = useTheme();
  const [controls] = useState(() => new StageControls());
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Declared first, so ScrollTrigger is on before the triggers below exist.
  useLayoutEffect(() => {
    if (motion === "full") return startScrollTrigger();
  }, [motion]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const stage = stageRef.current;
      // `motion` already covers prefers-reduced-motion. See ThemeProvider.
      if (!root || !stage || motion === "reduced") return;

      const pageTop = () => root.getBoundingClientRect().top + window.scrollY;

      const scrubMorph = (scrollTrigger: ScrollTrigger.Vars) => {
        const field = { morph: MORPH_VALUE.LATTICE };
        gsap
          .timeline({
            defaults: { duration: 1, ease: "power1.inOut" },
            scrollTrigger: { ...scrollTrigger, scrub: SCRUB_SECONDS },
            onUpdate: () => controls.setMorph(field.morph),
          })
          .to(field, { morph: MORPH_VALUE.CLUSTERS })
          .to(field, { morph: MORPH_VALUE.CORE });
        return () => controls.setMorph(MORPH_VALUE.LATTICE);
      };

      const media = gsap.matchMedia();

      media.add(PINNED_QUERY, () => {
        ScrollTrigger.create({
          trigger: root,
          start: () => `top top+=${pageTop()}`,
          end: () => `bottom top+=${pageTop() + stage.offsetHeight}`,
          pin: stage,
          // The text column already gives the section its full height.
          pinSpacing: false,
        });
        // The middle of the stage, which sits between HUD bars of unequal height.
        const atStageMiddle = () => `center top+=${pageTop() + stage.offsetHeight / 2}`;
        const panels = gsap.utils.toArray<HTMLElement>("[data-stage-panel]");
        return scrubMorph({
          trigger: panels[0],
          start: atStageMiddle,
          endTrigger: panels[panels.length - 1],
          end: atStageMiddle,
        });
      });

      media.add(UNPINNED_QUERY, () =>
        scrubMorph({
          trigger: stage,
          start: () => `top top+=${pageTop()}`,
          end: () => `bottom top+=${pageTop() + stage.offsetHeight * 0.4}`,
        }),
      );
    },
    { scope: rootRef, dependencies: [motion, controls], revertOnUpdate: true },
  );

  return (
    <div ref={rootRef} className="relative isolate">
      {/*
        On a phone the stage takes the room that the headline and buttons leave free.
        From md up it lies behind the text. The pin moves it inside this wrapper, away
        from React's siblings.
      */}
      <div className="relative -z-10 md:absolute md:top-0 md:right-0 md:left-[42%]">
        <div
          ref={stageRef}
          className="h-[max(14.5rem,calc(100svh-var(--hud-top)-25.5rem))] md:h-[calc(100svh-var(--hud-top)-var(--hud-bottom))]"
        >
          <AdaptiveCanvasWrapper
            state="LATTICE"
            controls={controls}
            className="relative size-full max-md:mask-b-from-[calc(100%-4rem)] md:mask-l-from-88%"
          />
        </div>
      </div>

      {children}

      <section aria-label="Three stages of the work" className="page-gutter">
        <ol>
          {pipelineStages.map((stage, index) => (
            <li
              key={stage.state}
              data-stage-panel=""
              className="grid gap-x-10 gap-y-5 border-t border-hairline py-10 md:grid-cols-2 md:py-14 pinned:flex pinned:min-h-[calc(100svh-var(--hud-top)-var(--hud-bottom))] pinned:w-[42%] pinned:flex-col pinned:justify-center pinned:border-0"
            >
              <div>
                <p className="telemetry text-muted">
                  <span aria-hidden="true">{String(index + 1).padStart(2, "0")} / </span>
                  {stage.state}
                </p>
                <h2 className="mt-4 text-4xl md:text-5xl">{stage.name}</h2>
              </div>
              <div>
                <p className="max-w-[34ch] text-xl">{stage.summary}</p>
                <ul className="mt-4">
                  {systems
                    .filter((system) => system.stage === stage.state)
                    .map((system) => (
                      <li key={system.id}>
                        <Link
                          href={`/systems/${system.slug}`}
                          className="text-link inline-flex min-h-11 items-center"
                        >
                          {system.name}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
