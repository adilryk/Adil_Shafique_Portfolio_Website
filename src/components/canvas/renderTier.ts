"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "@/components/providers/ThemeProvider";

/**
 * "static" draws the CSS radial grid and never loads Three.js. "pending" lasts
 * from the first paint until the browser has said whether it has a GPU.
 */
export type RenderTier = "pending" | "static" | "mobile" | "desktop";

const MOBILE_QUERY = "(max-width: 47.99rem), (pointer: coarse)";

/**
 * What WebGPURenderer runs on. WebGL 2 is tried first on purpose. It opens in about
 * 10ms, while opening WebGPU was measured to freeze the page for over 400ms as it
 * loaded. The same TSL shaders run on both, and at the same frame rate.
 */
export type StageBackend = "WebGL 2" | "WebGPU";

type GpuStatus = "unknown" | "available" | "missing";

let gpuStatus: GpuStatus = "unknown";
let probeStarted = false;
let backend: StageBackend = "WebGL 2";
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

async function probe() {
  if (probeStarted) return;
  probeStarted = true;
  if (hasWebGL2()) {
    setGpuStatus("available");
    return;
  }
  backend = "WebGPU";
  setGpuStatus((await hasWebGPU()) ? "available" : "missing");
}

/** Only meaningful once the tier is "mobile" or "desktop". */
export const getStageBackend = (): StageBackend => backend;

/** Drops the stage to the static tier until the next full page load. */
export function reportGpuFailure() {
  setGpuStatus("missing");
}

function subscribeGpu(listener: () => void) {
  listeners.add(listener);
  void probe();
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

  if (motion === "reduced" || gpu === "missing") return "static";
  if (gpu === "unknown") return "pending";
  return isMobile ? "mobile" : "desktop";
}
