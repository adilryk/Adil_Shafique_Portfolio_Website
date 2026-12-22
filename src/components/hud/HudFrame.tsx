import Link from "next/link";
import { profile } from "@/data/profile";
import { HudControls } from "./HudControls";
import { HudNav } from "./HudNav";
import { DepthRuler, TelemetryBar } from "./TelemetryBar";

/** Each 11px crosshair is centered on the 1px line where two HUD bars meet. */
const CORNERS = [
  "left-[calc(var(--hud-left)-6px)] top-[calc(var(--hud-top)-6px)]",
  "right-3 top-[calc(var(--hud-top)-6px)]",
  "left-[calc(var(--hud-left)-6px)] bottom-[calc(var(--hud-bottom)-6px)]",
  "right-3 bottom-[calc(var(--hud-bottom)-6px)]",
] as const;

function Crosshair({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 11 11"
      className={`absolute hidden size-[11px] stroke-muted md:block ${className}`}
      aria-hidden="true"
    >
      <path d="M5.5 0v11M0 5.5h11" />
    </svg>
  );
}

/** Fixed instrument frame. The shell ignores the pointer; its controls opt in. */
export function HudFrame() {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 print:hidden">
      <header className="pointer-events-auto absolute inset-x-0 top-0 flex h-(--hud-top) items-center justify-between gap-4 border-b border-hairline bg-void px-5 md:px-4">
        <div className="flex items-center gap-5">
          <Link
            href="/"
            className="flex min-h-11 items-center font-display text-base font-medium tracking-[-0.02em] whitespace-nowrap hover:text-accent"
          >
            {profile.name}
          </Link>
          <p className="telemetry hidden items-center gap-2 border border-hairline px-2.5 py-1 text-muted lg:flex">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            SYS.ONLINE // LAHORE PK
          </p>
        </div>
        <div className="flex items-center gap-1 md:gap-3">
          <HudNav />
          <HudControls />
        </div>
      </header>

      <DepthRuler />
      <TelemetryBar />

      {CORNERS.map((corner) => (
        <Crosshair key={corner} className={corner} />
      ))}
    </div>
  );
}
