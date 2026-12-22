"use client";

import { useEffect, useRef } from "react";
import { Color, MathUtils, PerspectiveCamera, Scene, WebGPURenderer } from "three/webgpu";
import { ACCENTS } from "@/components/providers/theme";
import { useTheme } from "@/components/providers/ThemeProvider";
import { getStageBackend } from "./renderTier";
import { stage, type StageValues } from "./StageDirector";
import { createNeuralField, FIELD_RADIUS, LATTICE_SIZE } from "./tsl/neuralFieldShader";

interface NeuralStageProps {
  readonly tier: "desktop" | "mobile";
  readonly onFailure: () => void;
}

const MAX_PIXEL_RATIO = { desktop: 1.5, mobile: 1.25 } as const;
const BACKGROUND = "#05070A";
const FIELD_OF_VIEW = 38;
const HALF_VIEW_TANGENT = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
/** Longest step a single frame may take, so a stalled tab does not lurch. */
const MAX_DELTA_SECONDS = 1 / 20;

/** Leaves room for the fade-in before more shaders are built. */
const WARM_UP_GAP_MS = 450;

const RESTING_PITCH = 0.3;
const CALM_PITCH = 0.1;
/** Fastest pointer speed the field reacts to, in half screens per second. */
const MAX_POINTER_SPEED = 3;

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
 * tier and a stable callback, so neither a visitor's settings nor a change of
 * page rebuilds the GPU. What to draw comes from the stage director.
 */
export function NeuralStage({ tier, onFailure }: NeuralStageProps) {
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
    let lastTime = 0;

    // The renderer must create its own canvas. Given one from outside, it
    // leaves the WebGL 2 context alive after dispose().
    const backend = getStageBackend();
    const renderer = new WebGPURenderer({
      antialias: false,
      forceWebGL: backend === "WebGL 2",
    });
    const canvas = renderer.domElement;
    canvas.className =
      "absolute inset-0 block size-full opacity-0 transition-opacity duration-350 ease-out";

    const scene = new Scene();
    scene.background = new Color(BACKGROUND);
    const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 200);
    const field = createNeuralField(LATTICE_SIZE[tier]);
    const { uniforms } = field;
    scene.add(field.object);

    const accentTarget = new Color(accentHex(initialAccentRef.current));
    accentTargetRef.current = accentTarget;
    uniforms.uAccentColor.value.copy(accentTarget);

    const view = { width: 1, height: 1 };
    /** Across the canvas, -1 to 1, y up. `x` and `y` trail the real position. */
    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0, seen: false };
    /** Screens scrolled. Read in the event, so a frame never measures the page. */
    let scrollTarget = window.scrollY / window.innerHeight;
    uniforms.uScroll.value = scrollTarget;

    const toViewX = (clientX: number) => (clientX / view.width) * 2 - 1;
    const toViewY = (clientY: number) => 1 - (clientY / view.height) * 2;

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      if (clientWidth === 0 || clientHeight === 0) return false;
      view.width = clientWidth;
      view.height = clientHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO[tier]));
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / clientHeight;
      return true;
    };

    /** Shifts the lens instead of the field, so a field off to one side is not stretched. */
    const aimCamera = ({ x, y, zoom }: Readonly<StageValues>) => {
      camera.position.z =
        FIELD_RADIUS / (HALF_VIEW_TANGENT * Math.min(1, camera.aspect) * Math.max(zoom, 0.05));
      const { width, height } = view;
      camera.setViewOffset(width, height, (-x * width) / 2, (y * height) / 2, width, height);
      const halfHeight = HALF_VIEW_TANGENT * camera.position.z;
      uniforms.uViewHalfSize.value.set(halfHeight * camera.aspect, halfHeight);
    };

    const followPointer = (delta: number, { x, y }: Readonly<StageValues>) => {
      const follow = 1 - Math.exp(-9 * delta);
      const stepX = (pointer.targetX - pointer.x) * follow;
      const stepY = (pointer.targetY - pointer.y) * follow;
      pointer.x += stepX;
      pointer.y += stepY;
      uniforms.uPointer.value.set(pointer.x - x, pointer.y - y);

      const velocity = uniforms.uPointerVelocity.value;
      if (delta > 0) {
        const settle = 1 - Math.exp(-7 * delta);
        velocity.x += (stepX / delta - velocity.x) * settle;
        velocity.y += (stepY / delta - velocity.y) * settle;
        velocity.clampLength(0, MAX_POINTER_SPEED);
      }
      uniforms.uPointerStrength.value = MathUtils.damp(
        uniforms.uPointerStrength.value,
        pointer.seen ? 1 : 0,
        4,
        delta,
      );
    };

    const turnField = (delta: number, { flow, span, rotationSpeed }: Readonly<StageValues>) => {
      const calm = Math.max(flow, span);
      const { uYaw, uPitch, uTime, uScroll } = uniforms;
      uScroll.value = MathUtils.damp(uScroll.value, scrollTarget, 8, delta);

      uYaw.value += delta * rotationSpeed * 0.5 * (1 - calm);
      // A lattice across the screen faces the reader. It finishes the turn it is on.
      const facing = Math.round(uYaw.value / Math.PI) * Math.PI + Math.sin(uTime.value * 0.16) * 0.07;
      uYaw.value += (facing - uYaw.value) * (1 - Math.exp(-2.4 * delta)) * calm;

      const depth = Math.min(1, uScroll.value / 5);
      uPitch.value = MathUtils.lerp(RESTING_PITCH + depth * 0.35, CALM_PITCH + depth * 0.1, calm);
    };

    const applyFocus = (delta: number, { x, y }: Readonly<StageValues>) => {
      const { focus } = stage;
      const { uFocusCenter, uFocusHalfSize, uFocusStrength } = uniforms;
      if (focus) {
        uFocusCenter.value.set(
          toViewX(focus.left + focus.width / 2) - x,
          toViewY(focus.top + focus.height / 2) - y,
        );
        uFocusHalfSize.value.set(focus.width / view.width, focus.height / view.height);
      }
      uFocusStrength.value = MathUtils.damp(uFocusStrength.value, focus ? 1 : 0, 4, delta);
    };

    const drawFrame = (delta: number) => {
      const values = stage.advance(delta, view.width, view.height);
      uniforms.uMorph.value = values.morph;
      uniforms.uDispersion.value = values.dispersion;
      uniforms.uFlow.value = values.flow;
      uniforms.uSpan.value = values.span;
      uniforms.uIntensity.value = values.intensity;
      uniforms.uReactivity.value = values.reactivity;
      uniforms.uQuiet.value = values.quiet;
      // Text runs the full width of a phone, so no side of it is free.
      uniforms.uReadingEdge.value = tier === "mobile" ? 2 : 0.1;
      aimCamera(values);
      followPointer(delta, values);
      turnField(delta, values);
      applyFocus(delta, values);

      const ripple = stage.takeRipple();
      if (ripple) {
        uniforms.uRippleOrigin.value.set(
          toViewX(ripple.clientX) - values.x,
          toViewY(ripple.clientY) - values.y,
        );
        uniforms.uRippleAge.value = 0;
      }
      uniforms.uAccentColor.value.lerp(accentTarget, 1 - Math.exp(-6 * delta));
      field.advance(delta, values.rotationSpeed);
      renderer.render(scene, camera);
    };

    const tick = (time: number) => {
      const delta = Math.min((time - lastTime) / 1000, MAX_DELTA_SECONDS);
      lastTime = time;
      drawFrame(Math.max(0, delta));
    };

    // The canvas is fixed to the screen, so a hidden tab is the only time it is out of view.
    const updateRunning = () => {
      const shouldRun = ready && !disposed && !document.hidden;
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
      // Resizing clears the canvas, so redraw before the browser paints.
      if (ready && resize() && running) drawFrame(0);
    });
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.targetX = toViewX(event.clientX);
      pointer.targetY = toViewY(event.clientY);
      if (!pointer.seen) {
        // Arrives where it enters, instead of sweeping in from the last place.
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
        pointer.seen = true;
      }
    };
    const onPointerLeave = () => {
      pointer.seen = false;
    };
    const onScroll = () => {
      scrollTarget = window.scrollY / window.innerHeight;
    };

    const start = async () => {
      await renderer.init();
      if (disposed) return;
      container.append(canvas);
      resize();
      // The particles are all that the first frame needs.
      field.showOnly("particles");
      await renderer.compileAsync(scene, camera);
      if (disposed) return;

      ready = true;
      resize();
      drawFrame(0);
      stopFrameLoop(renderer);
      canvas.style.opacity = "1";
      updateRunning();

      stage.setInfo({ backend, particleCount: field.particleCount });

      // Build the other parts once the field is up, one at a time, so that the
      // first change of shape does not hitch either.
      for (const part of ["arcs", "halo"] as const) {
        await new Promise((resolve) => window.setTimeout(resolve, WARM_UP_GAP_MS));
        if (disposed) return;
        field.showOnly(part);
        await renderer.compileAsync(scene, camera);
      }
    };

    resizeObserver.observe(container);
    document.addEventListener("visibilitychange", updateRunning);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    const startup = start().catch(fail);

    return () => {
      disposed = true;
      running = false;
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", updateRunning);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);

      stage.setInfo(null);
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
  }, [tier, onFailure]);

  return <div ref={containerRef} className="absolute inset-0" />;
}
