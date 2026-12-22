"use client";

import { useRef } from "react";
import { CommandPalette, type CommandPaletteHandle } from "./CommandPalette";
import { HudDrawer } from "./HudDrawer";

/** Joins the phone drawer to the palette, so its search button can open it. */
export function HudControls() {
  const paletteRef = useRef<CommandPaletteHandle>(null);

  return (
    <>
      <CommandPalette ref={paletteRef} />
      <HudDrawer onSearch={() => paletteRef.current?.toggle()} />
    </>
  );
}
