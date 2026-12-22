"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "./gsap";
import { useTheme } from "./ThemeProvider";

/** GSAP's own defaults, put back when Lenis stops. */
const DEFAULT_LAG_SMOOTHING = [500, 33] as const;

/** Lenis smooths the wheel only. Phones and most tablets have none. */
const WHEEL_QUERY = "(any-pointer: fine)";

const FRAME_MS = 1000 / 60;

/**
 * Smooths wheel scrolling on GSAP's clock, so scroll position and every
 * scroll-linked animation update in the same frame. Lenis joins the clock only
 * while the page glides, which lets GSAP put the clock to sleep in between.
 *
 * With motion reduced, or without a mouse or trackpad, Lenis does not exist and
 * the browser scrolls natively. Its touch listeners would only delay a phone.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const { motion } = useTheme();
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (motion === "reduced" || !window.matchMedia(WHEEL_QUERY).matches) return;

    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.12,
      // The site's motion setting already starts from the system preference, and
      // a visitor can override it. A second check here would ignore that choice.
      respectReducedMotion: false,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      // The page must hold still behind an open dialog.
      prevent: (node) => node.nodeName === "DIALOG",
    });
    lenisRef.current = lenis;

    let isGliding = false;
    const tick = (seconds: number) => {
      const now = seconds * 1000;
      // Time also passed while Lenis was idle. Count that as one normal frame,
      // or the first step would jump straight to the target.
      if (!isGliding) lenis.time = now - FRAME_MS;
      isGliding = true;
      lenis.raf(now);
      if (!lenis.isSmooth) stopTicking();
    };
    const stopTicking = () => {
      isGliding = false;
      gsap.ticker.remove(tick);
    };
    // Lenis reports the wheel just before it acts on it, so look once it has.
    const startTicking = () =>
      queueMicrotask(() => {
        if (lenis.isSmooth && !isGliding) gsap.ticker.add(tick);
      });
    // A glide in progress would undo the scroll that a key or a focus change makes.
    const stopGlide = () => lenis.reset();

    const stopWheel = lenis.on("virtual-scroll", startTicking);
    const stopUpdates = lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.lagSmoothing(0);
    window.addEventListener("keydown", stopGlide);

    return () => {
      window.removeEventListener("keydown", stopGlide);
      stopWheel();
      stopUpdates();
      stopTicking();
      gsap.ticker.lagSmoothing(...DEFAULT_LAG_SMOOTHING);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [motion]);

  // Nothing on GSAP's clock should run in a tab nobody can see.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) gsap.ticker.sleep();
      else gsap.ticker.wake();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  // Leftover momentum from the last page must not carry into the next one.
  useLayoutEffect(() => {
    lenisRef.current?.reset();
  }, [pathname]);

  return children;
}
