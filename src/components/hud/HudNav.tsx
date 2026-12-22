"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { gsap, useGSAP } from "@/components/providers/gsap";
import { routes } from "@/data/profile";

const navRoutes = routes.filter((route) => route.href !== "/");

interface Place {
  readonly x: number;
  readonly width: number;
}

const isReduced = () => document.documentElement.dataset.motion === "reduced";

export function HudNav() {
  const pathname = usePathname();
  const listRef = useRef<HTMLUListElement>(null);
  const pillRef = useRef<HTMLLIElement>(null);
  /** Where the pill rests. Null while no page in the menu is open. */
  const placeRef = useRef<Place | null>(null);

  const findPlace = (): Place | null => {
    const item = listRef.current?.querySelector<HTMLElement>("[data-current]");
    return item ? { x: item.offsetLeft, width: item.offsetWidth } : null;
  };

  useGSAP(
    () => {
      const pill = pillRef.current;
      if (!pill) return;
      const from = placeRef.current;
      const to = findPlace();
      placeRef.current = to;

      if (!to) {
        gsap.to(pill, { opacity: 0, duration: isReduced() ? 0 : 0.18 });
        return;
      }
      // The width is set once. The slide itself only moves and scales the pill.
      gsap.set(pill, { width: to.width });
      if (!from || isReduced()) {
        gsap.set(pill, { x: to.x, scaleX: 1 });
        gsap.to(pill, { opacity: 1, duration: isReduced() ? 0 : 0.18 });
        return;
      }
      gsap.set(pill, { opacity: 1 });
      gsap.fromTo(
        pill,
        { x: from.x, scaleX: from.width / to.width },
        { x: to.x, scaleX: 1, duration: 0.5, ease: "back.out(1.35)" },
      );
    },
    { dependencies: [pathname] },
  );

  // Labels change width once, when the web font replaces the fallback.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      const place = findPlace();
      const last = placeRef.current;
      if (!place || (last && last.x === place.x && last.width === place.width)) return;
      placeRef.current = place;
      gsap.killTweensOf(pillRef.current);
      gsap.set(pillRef.current, { ...place, scaleX: 1, opacity: 1 });
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="Main" className="hidden md:block">
      <ul ref={listRef} className="relative flex">
        <li
          ref={pillRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-[calc(50%-1rem)] left-0 h-8 origin-left border-b-2 border-accent bg-white/8 opacity-0"
        />
        {navRoutes.map((route) => {
          const isCurrent = pathname === route.href;
          const isWithin = isCurrent || pathname.startsWith(`${route.href}/`);
          return (
            <li key={route.href} data-current={isWithin ? "" : undefined}>
              <Link
                href={route.href}
                aria-current={isCurrent ? "page" : undefined}
                data-scramble=""
                className={`press telemetry relative flex h-(--hud-top) items-center px-3 ${
                  isWithin ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {route.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
