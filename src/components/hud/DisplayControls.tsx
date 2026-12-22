"use client";

import { ACCENTS } from "@/components/providers/theme";
import { useTheme } from "@/components/providers/ThemeProvider";

interface AccentSwitchProps {
  /** Size of each button, which is larger than the swatch inside it. */
  readonly buttonClassName: string;
}

export function AccentSwitch({ buttonClassName }: AccentSwitchProps) {
  const { accent, setAccent } = useTheme();

  return (
    <div role="group" aria-label="Accent color" className="flex">
      {ACCENTS.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={accent === option.id}
          aria-label={option.name}
          title={option.name}
          onClick={() => setAccent(option.id)}
          className={`grid place-items-center ${buttonClassName}`}
        >
          <span
            className={`size-3 ${
              accent === option.id
                ? "outline outline-offset-2 outline-ink"
                : "opacity-60 hover:opacity-100"
            }`}
            style={{ backgroundColor: option.hex }}
          />
        </button>
      ))}
    </div>
  );
}

export function MotionToggle({ className }: { className: string }) {
  const { motion, setMotion } = useTheme();
  const isReduced = motion === "reduced";

  return (
    <button
      type="button"
      aria-pressed={isReduced}
      onClick={() => setMotion(isReduced ? "full" : "reduced")}
      className={`telemetry text-muted hover:text-ink ${className}`}
    >
      Reduce motion:{" "}
      <span className="inline-block w-[3ch] text-left text-ink">{isReduced ? "On" : "Off"}</span>
    </button>
  );
}
