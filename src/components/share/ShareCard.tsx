import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

/*
 * Drawn by Satori, not a browser. Only inline flexbox styles work here, and any
 * div with more than one child must set display: flex.
 */
export const CARD_SIZE = { width: 1200, height: 630 };
export const CARD_TYPE = "image/png";

/** Copies of the tokens in globals.css, which Satori cannot read. */
export const COLOR = {
  void: "#05070A",
  ink: "#EAECEF",
  muted: "#7D8899",
  accent: "#38BDF8",
  /** Brighter than the site's hairline, which vanishes in a small preview. */
  hairline: "rgba(255, 255, 255, 0.16)",
} as const;

const DISPLAY = "Space Grotesk";
const MONO = "JetBrains Mono";

const [displayMedium, displayBold, monoMedium] = await Promise.all([
  readFile(join(process.cwd(), "src/assets/fonts/SpaceGrotesk-Medium.ttf")),
  readFile(join(process.cwd(), "src/assets/fonts/SpaceGrotesk-Bold.ttf")),
  readFile(join(process.cwd(), "src/assets/fonts/JetBrainsMono-Medium.ttf")),
]);

/** Distance from the edge of the card to the frame. */
const INSET = 36;
const CROSS = 25;

const corners = [
  { top: INSET, left: INSET },
  { top: INSET, left: CARD_SIZE.width - INSET - 1 },
  { top: CARD_SIZE.height - INSET - 1, left: INSET },
  { top: CARD_SIZE.height - INSET - 1, left: CARD_SIZE.width - INSET - 1 },
];

function Crosshair({ top, left }: { top: number; left: number }) {
  const reach = (CROSS - 1) / 2;
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        top: top - reach,
        left: left - reach,
        width: CROSS,
        height: CROSS,
      }}
    >
      <div
        style={{ position: "absolute", top: reach, left: 0, width: CROSS, height: 1, background: COLOR.accent }}
      />
      <div
        style={{ position: "absolute", top: 0, left: reach, width: 1, height: CROSS, background: COLOR.accent }}
      />
    </div>
  );
}

interface TelemetryProps {
  readonly children: string;
  readonly color?: string;
  readonly size?: number;
}

/** One line of small capitals in the readout face. */
export function Telemetry({ children, color = COLOR.muted, size = 22 }: TelemetryProps) {
  return (
    <div style={{ fontFamily: MONO, fontSize: size, letterSpacing: "0.08em", color }}>
      {children.toUpperCase()}
    </div>
  );
}

interface ShareCardProps {
  readonly topLeft: string;
  readonly topRight?: string;
  readonly children: ReactNode;
  readonly footer: ReactNode;
}

function ShareCard({ topLeft, topRight, children, footer }: ShareCardProps) {
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        backgroundColor: COLOR.void,
        backgroundImage:
          "radial-gradient(circle at 85% 10%, rgba(56, 189, 248, 0.22), rgba(56, 189, 248, 0) 60%)",
        color: COLOR.ink,
        fontFamily: DISPLAY,
        fontWeight: 500,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "absolute",
          top: INSET,
          left: INSET,
          width: CARD_SIZE.width - INSET * 2,
          height: CARD_SIZE.height - INSET * 2,
          border: `1px solid ${COLOR.hairline}`,
          padding: "40px 48px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <Telemetry color={COLOR.accent}>{topLeft}</Telemetry>
          {topRight ? <Telemetry>{topRight}</Telemetry> : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>{children}</div>
        {footer}
      </div>
      {corners.map((corner) => (
        <Crosshair key={`${corner.top}-${corner.left}`} {...corner} />
      ))}
    </div>
  );
}

export function renderShareCard(props: ShareCardProps): ImageResponse {
  return new ImageResponse(<ShareCard {...props} />, {
    ...CARD_SIZE,
    fonts: [
      { name: DISPLAY, data: displayMedium, weight: 500, style: "normal" },
      { name: DISPLAY, data: displayBold, weight: 700, style: "normal" },
      { name: MONO, data: monoMedium, weight: 500, style: "normal" },
    ],
  });
}
