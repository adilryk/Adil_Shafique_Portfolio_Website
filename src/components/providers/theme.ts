export type AccentId = "cyan" | "acid" | "amber";
export type MotionMode = "full" | "reduced";

export interface Accent {
  readonly id: AccentId;
  readonly name: string;
  readonly hex: string;
}

export const ACCENTS: readonly Accent[] = [
  { id: "cyan", name: "Cyan-Ice", hex: "#38BDF8" },
  { id: "acid", name: "Phosphor Acid", hex: "#A3E635" },
  { id: "amber", name: "Aerospace Amber", hex: "#F59E0B" },
];

export const ACCENT_STORAGE_KEY = "hud.accent";
export const MOTION_STORAGE_KEY = "hud.motion";

/** Runs in <head> before first paint, so a saved theme never flashes. */
export const themeInitScript = `(function(){var d=document.documentElement.dataset,a=null,m=null;try{a=localStorage.getItem("${ACCENT_STORAGE_KEY}");m=localStorage.getItem("${MOTION_STORAGE_KEY}")}catch(e){}if(${JSON.stringify(
  ACCENTS.map((accent) => accent.id),
)}.indexOf(a)>-1)d.accent=a;d.motion=m==="reduced"||m==="full"?m:matchMedia("(prefers-reduced-motion: reduce)").matches?"reduced":"full"})()`;
