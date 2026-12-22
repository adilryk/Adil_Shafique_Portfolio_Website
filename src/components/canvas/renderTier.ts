"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";

/** "static" draws the CSS radial grid and never loads Three.js. */
export type RenderTier = "static" | "mobile" | "desktop";

const MOBILE_QUERY = "(max-width: 47.99rem), (pointer: coarse)";

type GpuStatus = "unknown" | "available" | "missing";

let gpuStatus: GpuStatus = "unknown";
let probeStarted = false;
const listeners = new Set<() => void>();

function setGpuStatus(status: GpuStatus) {
  if (gpuStatus === status) return;
  gpuStatus = status;
  listeners.forEach((listener) => listener());
}

function hasWebGL2(): boolean {
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!context) return false;
  // Browsers cap live contexts, so hand this one back at once.
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return true;
}

async function hasWebGPU(): Promise<boolean> {
  const gpu = (navigator as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  if (!gpu) return false;
  try {
    return (await gpu.requestAdapter()) !== null;
  } catch {
    return false;
  }
}

function probeWhenIdle() {
  if (probeStarted) return;
  probeStarted = true;
  const probe = async () => {
    setGpuStatus((await hasWebGPU()) || hasWebGL2() ? "available" : "missing");
  };
  // Text and controls come first. Safari has no requestIdleCallback.
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => void probe(), { timeout: 1500 });
  } else {
    window.setTimeout(() => void probe(), 200);
  }
}

/** Drops every stage to the static tier until the next full page load. */
export function reportGpuFailure() {
  setGpuStatus("missing");
}

function subscribeGpu(listener: () => void) {
  listeners.add(listener);
  probeWhenIdle();
  return () => {
    listeners.delete(listener);
  };
}

function subscribeMobile(listener: () => void) {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

function useGpuStatus(): GpuStatus {
  return useSyncExternalStore<GpuStatus>(
    subscribeGpu,
    () => gpuStatus,
    () => "unknown",
  );
}

/** True once the browser is known to have no usable GPU context. */
export function useGpuMissing(): boolean {
  return useGpuStatus() === "missing";
}

export function useRenderTier(): RenderTier {
  const { motion } = useTheme();
  const gpu = useGpuStatus();
  const isMobile = useSyncExternalStore(
    subscribeMobile,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );

  if (motion === "reduced" || gpu !== "available") return "static";
  return isMobile ? "mobile" : "desktop";
}
