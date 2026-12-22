"use client";

import { useEffect, useRef } from "react";
import { AccentSwitch, MotionToggle } from "./DisplayControls";

const TICKS = Array.from({ length: 21 }, (_, index) => index);

const pad = (value: number) => String(Math.round(value)).padStart(4, "0");

interface Viewport {
  readonly scrollY: number;
  /** How far down the page, 0 to 1. */
  readonly depth: number;
}

/**
 * Calls `write` at most once per frame while the page scrolls or resizes. It
 * measures in the event handlers, where layout is still clean, so a frame only
 * ever writes. Phones don't show these readouts, so nothing runs there.
 */
function onViewportChange(write: (viewport: Viewport) => void): () => void {
  const isShown = window.matchMedia("(min-width: 48rem)");
  let frame = 0;
  let scrollY = 0;
  let range = 0;

  const onScroll = () => {
    if (!isShown.matches) return;
    scrollY = window.scrollY;
    if (frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      write({ scrollY, depth: range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0 });
    });
  };
  const onResize = () => {
    range = document.documentElement.scrollHeight - window.innerHeight;
    onScroll();
  };

  // Observing also reports the size once, which draws the first values.
  const observer = new ResizeObserver(onResize);
  observer.observe(document.body);
  window.addEventListener("resize", onResize);
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", onScroll);
  };
}

/** Left edge: a ruler whose marker shows how far down the page you are. */
export function DepthRuler() {
  const markerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(
    () =>
      onViewportChange(({ depth }) => {
        if (markerRef.current) {
          markerRef.current.style.transform = `translateY(${depth * 100}%)`;
        }
        if (labelRef.current) {
          labelRef.current.textContent = String(Math.round(depth * 100)).padStart(3, "0");
        }
      }),
    [],
  );

  return (
    <div
      aria-hidden="true"
      className="absolute top-(--hud-top) bottom-(--hud-bottom) left-0 hidden w-(--hud-left) border-r border-hairline bg-void md:block"
    >
      <div className="absolute inset-x-0 inset-y-6">
        <div className="absolute inset-0 flex flex-col items-end justify-between">
          {TICKS.map((tick) => (
            <span
              key={tick}
              className={`h-px bg-muted ${tick % 5 === 0 ? "w-3 opacity-80" : "w-1.5 opacity-40"}`}
            />
          ))}
        </div>
        <div ref={markerRef} className="absolute inset-0">
          <div className="absolute inset-x-0 top-0 flex -translate-y-1/2 items-center justify-end gap-1.5">
            <span ref={labelRef} className="telemetry text-[0.6875rem] text-accent">
              000
            </span>
            <span className="h-0.5 w-4 bg-accent" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CursorReadout() {
  const xRef = useRef<HTMLSpanElement>(null);
  const yRef = useRef<HTMLSpanElement>(null);
  const zRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    let x = 0;
    let y = 0;
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (xRef.current) xRef.current.textContent = pad(x);
        if (yRef.current) yRef.current.textContent = pad(y);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const stopWatching = onViewportChange(({ scrollY }) => {
      if (zRef.current) zRef.current.textContent = pad(scrollY);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      stopWatching();
    };
  }, []);

  return (
    <p aria-hidden="true" className="telemetry flex gap-4 text-muted tabular-nums">
      <span>
        X <span ref={xRef}>0000</span>
      </span>
      <span>
        Y <span ref={yRef}>0000</span>
      </span>
      <span>
        Z <span ref={zRef}>0000</span>
      </span>
    </p>
  );
}

/** Bottom edge: cursor position, accent color and motion preference. */
export function TelemetryBar() {
  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0 hidden h-(--hud-bottom) items-center justify-end gap-6 border-t border-hairline bg-void px-4 md:flex">
      <CursorReadout />
      <AccentSwitch buttonClassName="size-7" />
      <MotionToggle className="h-7" />
    </div>
  );
}
