"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { routes } from "@/data/profile";
import { AccentSwitch, MotionToggle } from "./DisplayControls";

/** The phone menu: everything the wider HUD keeps along its edges. */
export function HudDrawer({ onSearch }: { onSearch: () => void }) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        data-scramble=""
        className="telemetry flex min-h-11 items-center border border-hairline px-3 text-ink md:hidden"
      >
        Menu
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="drawer-motion mr-0 ml-auto h-dvh max-h-none w-[min(20rem,calc(100vw-3rem))] max-w-none border-l border-white/15 bg-void text-ink backdrop:bg-void/80"
      >
        <div className="flex min-h-full flex-col px-5 pb-6">
          <div className="flex h-(--hud-top) shrink-0 items-center justify-end">
            <button type="button" onClick={close} className="telemetry -mr-3 min-h-11 px-3 text-muted">
              Close
            </button>
          </div>

          <nav aria-label="Menu">
            <ul className="border-t border-hairline">
              {routes.map((route) => {
                const isCurrent = pathname === route.href;
                return (
                  <li key={route.href} className="border-b border-hairline">
                    <Link
                      href={route.href}
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={close}
                      className={`flex min-h-14 items-center font-display text-2xl tracking-[-0.03em] ${
                        isCurrent ? "text-accent" : ""
                      }`}
                    >
                      {route.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <button
            type="button"
            onClick={() => {
              close();
              onSearch();
            }}
            className="mt-6 min-h-12 border border-white/25 px-4 text-left font-semibold"
          >
            Search the site
          </button>

          <div className="mt-auto flex flex-wrap items-center justify-between pt-8">
            <MotionToggle className="min-h-11 whitespace-nowrap" />
            {/* Pulled out by the space around each swatch, so the last one meets the edge above. */}
            <div className="-mr-3 ml-auto">
              <AccentSwitch buttonClassName="h-11 w-9" />
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
