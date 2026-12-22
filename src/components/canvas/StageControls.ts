import type { NeuralFieldUniforms } from "./tsl/neuralFieldShader";

export interface StageValues {
  /** 0 = LATTICE, 1 = CLUSTERS, 2 = CORE. */
  readonly morph: number;
  readonly dispersion: number;
  readonly rotationSpeed: number;
}

export const DEFAULT_STAGE_VALUES: StageValues = {
  morph: 0,
  dispersion: 0.06,
  rotationSpeed: 0.3,
};

const MORPH_EASING_PER_SECOND = 2.6;

/**
 * The link between page controls and the shader. Setters write straight to the
 * TSL uniforms, so a slider drag never goes through React state. Values set
 * before the GPU is ready are kept and applied on attach.
 */
export class StageControls {
  private values: StageValues;
  private morphTarget: number;
  private uniforms: NeuralFieldUniforms | null = null;
  private onMorph: (() => void) | null = null;

  constructor(initial: Partial<StageValues> = {}) {
    this.values = { ...DEFAULT_STAGE_VALUES, ...initial };
    this.morphTarget = this.values.morph;
  }

  get morph(): number {
    return this.values.morph;
  }

  attach(uniforms: NeuralFieldUniforms) {
    this.uniforms = uniforms;
    this.write();
  }

  detach(uniforms: NeuralFieldUniforms) {
    if (this.uniforms === uniforms) this.uniforms = null;
  }

  /** Reports morph changes that come from easing, not from `setMorph`. */
  watchMorph(listener: () => void): () => void {
    this.onMorph = listener;
    return () => {
      if (this.onMorph === listener) this.onMorph = null;
    };
  }

  /** Jumps to a value. Used while a slider is dragged. */
  setMorph(morph: number) {
    this.morphTarget = morph;
    this.set({ morph });
  }

  /** Eases to a value over the next frames. */
  easeMorph(morph: number) {
    this.morphTarget = morph;
  }

  setDispersion(dispersion: number) {
    this.set({ dispersion });
  }

  setRotationSpeed(rotationSpeed: number) {
    this.set({ rotationSpeed });
  }

  /** Called by the stage once per rendered frame. */
  advance(deltaSeconds: number) {
    const remaining = this.morphTarget - this.values.morph;
    if (remaining === 0) return;
    const morph =
      Math.abs(remaining) < 0.002
        ? this.morphTarget
        : this.values.morph + remaining * (1 - Math.exp(-MORPH_EASING_PER_SECOND * deltaSeconds));
    this.set({ morph });
    this.onMorph?.();
  }

  private set(change: Partial<StageValues>) {
    this.values = { ...this.values, ...change };
    this.write();
  }

  private write() {
    if (!this.uniforms) return;
    this.uniforms.uMorph.value = this.values.morph;
    this.uniforms.uDispersion.value = this.values.dispersion;
    this.uniforms.uRotationSpeed.value = this.values.rotationSpeed;
  }
}
