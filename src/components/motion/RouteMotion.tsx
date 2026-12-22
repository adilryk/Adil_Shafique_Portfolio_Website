"use client";

import { SplitText } from "gsap/SplitText";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { stage } from "@/components/canvas/StageDirector";
import { gsap, ScrollTrigger, startScrollTrigger, useGSAP } from "@/components/providers/gsap";
import { useTheme } from "@/components/providers/ThemeProvider";

gsap.registerPlugin(SplitText);

const ROUTE_SECONDS = 0.22;
/** An element starts its entrance once its top is this far up the screen. */
const ENTER_AT = 0.9;

const HIDDEN_LINE = { clipPath: "inset(-10% -5% 100% -5%)", yPercent: 70 };
const SHOWN_LINE = { clipPath: "inset(-15% -5% -25% -5%)", yPercent: 0 };

/** Lets each line of a heading rise out of its own mask, then removes the masks. */
function revealHeading(heading: HTMLElement, scrollTrigger?: ScrollTrigger.Vars) {
  const split = SplitText.create(heading, { type: "lines" });
  gsap.fromTo(split.lines, HIDDEN_LINE, {
    ...SHOWN_LINE,
    duration: 0.6,
    ease: "power4.out",
    stagger: 0.07,
    scrollTrigger,
    onComplete: () => split.revert(),
  });
}

/**
 * Holds the page and gives it motion: a short pass when the route changes,
 * headings that arrive line by line, and staggered entrances for anything marked
 * data-reveal-item. The page is complete in the HTML. What is on screen when the
 * site first loads is never hidden, so none of this can hold up the first paint.
 */
export function RouteMotion({ children }: { children: ReactNode }) {
  const { motion } = useTheme();
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);
  const scanRef = useRef<HTMLDivElement>(null);
  const lastPathRef = useRef(pathname);
  const lastClickRef = useRef<{ clientX: number; clientY: number } | null>(null);

  useEffect(() => {
    const remember = ({ clientX, clientY }: PointerEvent) => {
      lastClickRef.current = { clientX, clientY };
    };
    // A page opened from the keyboard has no point to spread from.
    const forget = () => {
      lastClickRef.current = null;
    };
    window.addEventListener("pointerdown", remember, { passive: true });
    window.addEventListener("keydown", forget);
    return () => {
      window.removeEventListener("pointerdown", remember);
      window.removeEventListener("keydown", forget);
    };
  }, []);

  // Declared first, so ScrollTrigger is on before the triggers below exist.
  useLayoutEffect(() => {
    if (motion === "full") return startScrollTrigger();
  }, [motion]);

  useGSAP(
    () => {
      const main = mainRef.current;
      const isNavigation = lastPathRef.current !== pathname;
      lastPathRef.current = pathname;
      if (!main || motion === "reduced") return;

      const foldLine = window.innerHeight * ENTER_AT;
      const isBelow = (element: Element) => element.getBoundingClientRect().top > foldLine;
      const start = `top ${ENTER_AT * 100}%`;

      // Splitting a heading rebuilds what is inside it. A link rebuilt that way would
      // no longer belong to React, and following it would reload the whole site.
      const headings = gsap.utils
        .toArray<HTMLElement>("h1, h2", main)
        .filter((heading) => heading.childElementCount === 0);
      const items = gsap.utils.toArray<HTMLElement>("[data-reveal-item]", main);
      const later = { headings: headings.filter(isBelow), items: items.filter(isBelow) };

      for (const heading of later.headings) {
        revealHeading(heading, { trigger: heading, start, once: true });
      }
      if (later.items.length > 0) {
        gsap.set(later.items, { opacity: 0, y: 28 });
        ScrollTrigger.batch(later.items, {
          start,
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: 0.55,
              ease: "power3.out",
              stagger: 0.07,
              clearProps: "opacity,transform",
            }),
        });
      }

      if (!isNavigation) return;
      document.documentElement.dataset.navigated = "";
      stage.ripple(
        lastClickRef.current ?? {
          clientX: window.innerWidth / 2,
          clientY: window.innerHeight / 2,
        },
      );
      for (const heading of headings) {
        if (!later.headings.includes(heading)) revealHeading(heading);
      }
      const now = items.filter((item) => !later.items.includes(item));
      if (now.length > 0) {
        gsap.from(now, {
          opacity: 0,
          y: 20,
          duration: 0.45,
          ease: "power3.out",
          stagger: 0.05,
          clearProps: "opacity,transform",
        });
      }
      gsap.fromTo(
        main,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: ROUTE_SECONDS, ease: "power2.out", clearProps: "opacity,transform" },
      );
      gsap
        .timeline({ defaults: { duration: ROUTE_SECONDS, ease: "power1.inOut" } })
        .fromTo(scanRef.current, { y: 0 }, { y: () => window.innerHeight })
        .fromTo(
          scanRef.current,
          { opacity: 0 },
          { opacity: 1, duration: ROUTE_SECONDS / 2, repeat: 1, yoyo: true },
          0,
        );
    },
    { scope: mainRef, dependencies: [pathname, motion], revertOnUpdate: true },
  );

  return (
    <>
      <main ref={mainRef} id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <div
        ref={scanRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-30 -mt-24 h-24 border-b border-accent bg-linear-to-b from-transparent to-accent/12 opacity-0 print:hidden"
      />
    </>
  );
}
