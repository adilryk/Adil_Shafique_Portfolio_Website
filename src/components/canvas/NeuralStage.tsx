"use client";

import { useEffect, useRef } from "react";
import { Color, PerspectiveCamera, Scene, WebGPURenderer } from "three/webgpu";
import { ACCENTS } from "@/components/providers/theme";
import { useTheme } from "@/components/providers/ThemeProvider";
import type { StageControls } from "./StageControls";
import { createNeuralField, FIELD_RADIUS, LATTICE_SIZE } from "./tsl/neuralFieldShader";

export interface StageInfo {
  readonly backend: "WebGPU" | "WebGL 2";
  readonly particleCount: number;
}

interface NeuralStageProps {
  readonly tier: "desktop" | "mobile";
  readonly controls: StageControls;
  readonly onReady?: (info: StageInfo) => void;
  readonly onFailure: () => void;
}

const MAX_PIXEL_RATIO = { desktop: 1.5, mobile: 1.25 } as const;
const BACKGROUND = "#05070A";
const FIELD_OF_VIEW = 38;
/** Longest step a single frame may take, so a stalled tab does not lurch. */
const MAX_DELTA_SECONDS = 1 / 20;

const accentHex = (id: string) => ACCENTS.find((accent) => accent.id === id)?.hex ?? ACCENTS[0].hex;

/**
 * `render()` starts a requestAnimationFrame loop inside the renderer, and
 * `setAnimationLoop(null)` only clears the callback. Three.js has no public way
 * to stop that loop short of `dispose()`, so a real pause needs its internal
 * handle. `setAnimationLoop(callback)` starts it again.
 */
function stopFrameLoop(renderer: WebGPURenderer) {
  // Before init there is no loop yet, and setAnimationLoop would trigger one.
  if (!renderer.initialized) return;
  void renderer.setAnimationLoop(null);
  (renderer as unknown as { _animation?: { stop?: () => void } | null })._animation?.stop?.();
}

/**
 * Owns one renderer from creation to disposal. The effect depends only on the
 * tier and stable callbacks, so nothing a visitor adjusts rebuilds the GPU.
 */
export function NeuralStage({ tier, controls, onReady, onFailure }: NeuralStageProps) {
  const { accent } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const accentTargetRef = useRef<Color | null>(null);
  const initialAccentRef = useRef(accent);

  useEffect(() => {
    initialAccentRef.current = accent;
    accentTargetRef.current?.set(accentHex(accent));
  }, [accent]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let ready = false;
    let running = false;
    let inView = false;
    let lastTime = 0;

    // The renderer must create its own canvas. Given one from outside, it
    // leaves the WebGL 2 context alive after dispose().
    const renderer = new WebGPURenderer({ antialias: false });
    const canvas = renderer.domElement;
    canvas.className =
      "absolute inset-0 block size-full opacity-0 transition-opacity duration-700 ease-out";

    const scene = new Scene();
    scene.background = new Color(BACKGROUND);
    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 50);
    const field = createNeuralField(LATTICE_SIZE[tier]);
    const { uniforms } = field;
    scene.add(field.object);

    const accentTarget = new Color(accentHex(initialAccentRef.current));
    accentTargetRef.current = accentTarget;
    uniforms.uAccentColor.value.copy(accentTarget);
    controls.attach(uniforms);

    /** `x` and `y` are the place over the canvas, from -1 to 1. */
    const pointer = { clientX: 0, clientY: 0, x: 0, y: 0, seen: false };

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = container;
      if (width === 0 || height === 0) return false;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO[tier]));
      renderer.setSize(width, height, false);

      // Back the camera off until the field fits the narrower side.
      const tangent = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
      camera.aspect = width / height;
      camera.position.z = FIELD_RADIUS / (tangent * Math.min(1, camera.aspect));
      camera.updateProjectionMatrix();
      const halfHeight = tangent * camera.position.z;
      uniforms.uViewHalfSize.value.set(halfHeight * camera.aspect, halfHeight);
      return true;
    };

    // Runs in event handlers, before the frame changes anything. Measuring inside
    // the frame would make the browser lay the page out a second time.
    const locatePointer = () => {
      if (!pointer.seen) return;
      const box = container.getBoundingClientRect();
      pointer.x = ((pointer.clientX - box.left) / box.width) * 2 - 1;
      pointer.y = 1 - ((pointer.clientY - box.top) / box.height) * 2;
    };

    const followPointer = (delta: number) => {
      const isOver = pointer.seen && Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1;
      if (isOver) {
        const follow = 1 - Math.exp(-7 * delta);
        uniforms.uPointer.value.x += (pointer.x - uniforms.uPointer.value.x) * follow;
        uniforms.uPointer.value.y += (pointer.y - uniforms.uPointer.value.y) * follow;
      }
      const strength = isOver ? 1 : 0;
      uniforms.uPointerStrength.value +=
        (strength - uniforms.uPointerStrength.value) * (1 - Math.exp(-4 * delta));
    };

    const drawFrame = (delta: number) => {
      controls.advance(delta);
      followPointer(delta);
      uniforms.uAccentColor.value.lerp(accentTarget, 1 - Math.exp(-6 * delta));
      field.advance(delta);
      renderer.render(scene, camera);
    };

    const tick = (time: number) => {
      const delta = Math.min((time - lastTime) / 1000, MAX_DELTA_SECONDS);
      lastTime = time;
      drawFrame(Math.max(0, delta));
    };

    const updateRunning = () => {
      const shouldRun = ready && !disposed && inView && !document.hidden;
      if (shouldRun === running) return;
      running = shouldRun;
      if (running) {
        lastTime = performance.now();
        void renderer.setAnimationLoop(tick);
      } else {
        stopFrameLoop(renderer);
      }
    };

    const fail = (error: unknown) => {
      if (disposed) return;
      console.warn("The 3D stage stopped, so the static grid is shown instead.", error);
      onFailure();
    };

    renderer.onDeviceLost = fail;

    const resizeObserver = new ResizeObserver(() => {
      locatePointer();
      // Resizing clears the canvas, so redraw before the browser paints.
      if (ready && resize() && running) drawFrame(0);
    });
    const viewObserver = new IntersectionObserver((entries) => {
      inView = entries.at(-1)?.isIntersecting ?? false;
      updateRunning();
    });
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.clientX = event.clientX;
      pointer.clientY = event.clientY;
      pointer.seen = true;
      locatePointer();
    };
    const onPointerLeave = () => {
      pointer.seen = false;
    };

    const start = async () => {
      await renderer.init();
      if (disposed) return;
      container.append(canvas);
      resize();
      // Build every pipeline up front, so the first morph does not hitch.
      await renderer.compileAsync(scene, camera);
      if (disposed) return;

      ready = true;
      resize();
      drawFrame(0);
      stopFrameLoop(renderer);
      canvas.style.opacity = "1";
      updateRunning();

      const { backend } = renderer as unknown as { backend: { isWebGPUBackend?: boolean } };
      onReady?.({
        backend: backend.isWebGPUBackend === true ? "WebGPU" : "WebGL 2",
        particleCount: field.particleCount,
      });
    };

    resizeObserver.observe(container);
    viewObserver.observe(container);
    document.addEventListener("visibilitychange", updateRunning);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", locatePointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    const startup = start().catch(fail);

    return () => {
      disposed = true;
      running = false;
      resizeObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener("visibilitychange", updateRunning);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", locatePointer);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);

      controls.detach(uniforms);
      if (accentTargetRef.current === accentTarget) accentTargetRef.current = null;
      canvas.remove();
      stopFrameLoop(renderer);
      // On WebGL 2, compileAsync polls its programs every frame. Disposing under
      // it deletes them mid-poll and throws, so let the startup settle first.
      void startup.then(() => {
        field.dispose();
        return renderer.dispose();
      });
    };
  }, [tier, controls, onReady, onFailure]);

  return <div ref={containerRef} className="absolute inset-0" />;
}
