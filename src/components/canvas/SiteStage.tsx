"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { reportGpuFailure, useRenderTier } from "./renderTier";
import { sceneForPath, stage } from "./StageDirector";

const loadStage = () => import("./NeuralStage").then((module) => module.NeuralStage);
const NeuralStage = dynamic(loadStage, { ssr: false });

/**
 * The particle field behind every page. It lives in the root layout, so moving
 * between pages keeps one canvas and only changes what it is asked to show.
 */
export function SiteStage() {
  const tier = useRenderTier();
  const { motion } = useTheme();
  const pathname = usePathname();

  useLayoutEffect(() => {
    stage.setBase(sceneForPath(pathname));
  }, [pathname]);

  // Fetches Three.js while the browser is still looking for its GPU. With motion
  // reduced it is never needed, so it is never fetched.
  useEffect(() => {
    if (document.documentElement.dataset.motion === "full") void loadStage();
  }, [motion]);

  return (
    // The taller "large viewport" height keeps the canvas still when a phone hides its address bar.
    <div
      aria-hidden="true"
      data-render-tier={tier}
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh overflow-hidden print:hidden"
    >
      <div
        className={`static-grid radial-grid absolute inset-0 ${pathname === "/" ? "md:left-[42%]" : ""}`}
      />
      {(tier === "mobile" || tier === "desktop") && (
        <NeuralStage key={tier} tier={tier} onFailure={reportGpuFailure} />
      )}
    </div>
  );
}
