import type { StageState } from "@/data/systems";
import type { StageBackend } from "./renderTier";

export const MORPH_VALUE: Readonly<Record<StageState, number>> = {
  LATTICE: 0,
  CLUSTERS: 1,
  CORE: 2,
};

/** A place on the screen, in CSS pixels from the top left of the viewport. */
export interface Frame {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Everything a page can ask of the particle field. */
export interface StageScene {
  /** 0 = LATTICE, 1 = CLUSTERS, 2 = CORE. Fractions blend neighbors. */
  readonly morph: number;
  readonly dispersion: number;
  /** Radians per second. */
  readonly rotationSpeed: number;
  /** 1 turns the field into slow currents that fill the screen. */
  readonly flow: number;
  /** 1 stretches the lattice until it fills the screen and stops it turning. */
  readonly span: number;
  /** Brightness. Text sits on top of anything below about 0.5. */
  readonly intensity: number;
  /** How strongly the pointer moves the particles. */
  readonly reactivity: number;
  /** 1 dims the side of the screen where the text is, or all of a narrow one. */
  readonly quiet: number;
  /** The box the field is fitted into. Null means the whole screen. */
  readonly frame: Frame | null;
}

export const HOME_SCENE: StageScene = {
  morph: MORPH_VALUE.LATTICE,
  dispersion: 0.06,
  rotationSpeed: 0.3,
  flow: 0,
  span: 0,
  intensity: 1,
  reactivity: 1,
  quiet: 0,
  frame: null,
};

const FLOW_SCENE: StageScene = { ...HOME_SCENE, flow: 1, intensity: 0.6, reactivity: 0.6, quiet: 1 };

const LATTICE_SCENE: StageScene = {
  ...HOME_SCENE,
  dispersion: 0.02,
  span: 1,
  intensity: 0.5,
  reactivity: 0.45,
  quiet: 1,
};

/** What each page shows before anything on it asks for more. */
export function sceneForPath(pathname: string): StageScene {
  if (pathname === "/") return HOME_SCENE;
  if (pathname === "/systems" || pathname.startsWith("/systems/")) return FLOW_SCENE;
  return LATTICE_SCENE;
}

/** The numbers the renderer needs for one frame. */
export interface StageValues {
  morph: number;
  dispersion: number;
  rotationSpeed: number;
  flow: number;
  span: number;
  intensity: number;
  reactivity: number;
  quiet: number;
  /** Center of the field, -1 to 1 across the canvas, y up. */
  x: number;
  y: number;
  /** Size of the field. 1 fills the shorter side of the canvas. */
  zoom: number;
}

export interface StageInfo {
  readonly backend: StageBackend;
  readonly particleCount: number;
}

export interface Ripple {
  readonly clientX: number;
  readonly clientY: number;
}

const SHAPE_KEYS = ["morph", "flow", "span"] as const;
const PLACE_KEYS = ["dispersion", "rotationSpeed", "intensity", "reactivity", "quiet", "x", "y", "zoom"] as const;

/** Per second. Shapes pour slowly, so the change can be followed. */
const SHAPE_RATE = 2.6;
const SCROLLED_SHAPE_RATE = 9;
const PLACE_RATE = 3.4;
const SETTLED_PLACE_RATE = 24;
/** Seconds after a change of scene before places follow the scroll closely. */
const SETTLE_SECONDS = 1.1;

/** One component's requests. They apply until it lets go. */
export class StageLayer {
  private scene: Partial<StageScene> = {};

  constructor(
    private readonly director: StageDirector,
    /** True when the page's scroll position drives the shape. */
    readonly followsScroll: boolean,
  ) {}

  get requests(): Partial<StageScene> {
    return this.scene;
  }

  /** Eases to new values over the next frames. */
  set(change: Partial<StageScene>) {
    this.scene = { ...this.scene, ...change };
  }

  /** Applies a value at once. Used while a slider is dragged. */
  jump(change: Partial<Omit<StageScene, "frame">>) {
    this.set(change);
    this.director.jump(change);
  }

  remove() {
    this.director.removeLayer(this);
  }
}

/**
 * The link between the pages and the one particle field behind them. Pages say
 * what they want here, outside React, and the renderer reads it every frame.
 * Requests made before the GPU is ready simply wait.
 */
export class StageDirector {
  private base: StageScene = HOME_SCENE;
  private layers: readonly StageLayer[] = [];
  private values: StageValues | null = null;
  private sceneAge = 0;
  private pendingRipple: Ripple | null = null;
  private currentFocus: Frame | null = null;
  private currentInfo: StageInfo | null = null;
  private readonly infoListeners = new Set<() => void>();
  private morphListener: ((morph: number) => void) | null = null;

  setBase(scene: StageScene) {
    if (scene === this.base) return;
    this.base = scene;
    this.sceneAge = 0;
  }

  addLayer({ followsScroll = false } = {}): StageLayer {
    const layer = new StageLayer(this, followsScroll);
    this.layers = [...this.layers, layer];
    this.sceneAge = 0;
    return layer;
  }

  removeLayer(layer: StageLayer) {
    this.layers = this.layers.filter((entry) => entry !== layer);
    this.sceneAge = 0;
  }

  jump(change: Partial<StageValues>) {
    if (this.values) Object.assign(this.values, change);
  }

  /** Sends a ring through the field from a point on the screen. */
  ripple(from: Ripple) {
    this.pendingRipple = from;
  }

  takeRipple(): Ripple | null {
    const ripple = this.pendingRipple;
    this.pendingRipple = null;
    return ripple;
  }

  /** Lights up the particles behind one part of the page. */
  setFocus(frame: Frame | null) {
    this.currentFocus = frame;
  }

  get focus(): Frame | null {
    return this.currentFocus;
  }

  get info(): StageInfo | null {
    return this.currentInfo;
  }

  setInfo(info: StageInfo | null) {
    this.currentInfo = info;
    this.infoListeners.forEach((listener) => listener());
  }

  readonly subscribeInfo = (listener: () => void): (() => void) => {
    this.infoListeners.add(listener);
    return () => {
      this.infoListeners.delete(listener);
    };
  };

  /** Reports the shape while it eases, so a control can follow it. */
  watchMorph(listener: (morph: number) => void): () => void {
    this.morphListener = listener;
    return () => {
      if (this.morphListener === listener) this.morphListener = null;
    };
  }

  /** Moves every value toward what the page wants. Called once per frame. */
  advance(delta: number, viewWidth: number, viewHeight: number): Readonly<StageValues> {
    const layer = this.layers.at(-1);
    const target = place({ ...this.base, ...layer?.requests }, viewWidth, viewHeight);
    if (!this.values) {
      this.values = target;
      return this.values;
    }

    this.sceneAge += delta;
    const settled = Math.min(1, this.sceneAge / SETTLE_SECONDS) ** 3;
    const shapeRate =
      SHAPE_RATE + (layer?.followsScroll ? (SCROLLED_SHAPE_RATE - SHAPE_RATE) * settled : 0);
    const placeRate = PLACE_RATE + (SETTLED_PLACE_RATE - PLACE_RATE) * settled;
    const morphBefore = this.values.morph;
    for (const key of SHAPE_KEYS) this.values[key] = ease(this.values[key], target[key], shapeRate, delta);
    for (const key of PLACE_KEYS) this.values[key] = ease(this.values[key], target[key], placeRate, delta);
    if (this.values.morph !== morphBefore) this.morphListener?.(this.values.morph);
    return this.values;
  }
}

function ease(value: number, target: number, rate: number, delta: number): number {
  const remaining = target - value;
  return Math.abs(remaining) < 0.001 ? target : value + remaining * (1 - Math.exp(-rate * delta));
}

function place(scene: StageScene, viewWidth: number, viewHeight: number): StageValues {
  const { frame, ...values } = scene;
  if (!frame) {
    // A tall phone screen would shrink the field to its width. Let it run past the sides.
    const zoom = Math.max(1, Math.min(1.6, viewHeight / viewWidth));
    return { ...values, x: 0, y: 0, zoom };
  }
  return {
    ...values,
    x: ((frame.left + frame.width / 2) / viewWidth) * 2 - 1,
    y: 1 - ((frame.top + frame.height / 2) / viewHeight) * 2,
    zoom: Math.min(frame.width, frame.height) / Math.min(viewWidth, viewHeight),
  };
}

export const stage = new StageDirector();
