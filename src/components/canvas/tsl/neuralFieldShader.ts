import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedBufferGeometry,
  LineBasicNodeMaterial,
  LineSegments,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  SphereGeometry,
  SpriteNodeMaterial,
  Vector2,
  type Node,
} from "three/webgpu";
import {
  cameraPosition,
  cos,
  float,
  floor,
  fract,
  hash,
  instanceIndex,
  mix,
  normalWorld,
  positionGeometry,
  positionWorld,
  sin,
  smoothstep,
  step,
  uniform,
  uv,
  varying,
  vec3,
} from "three/tsl";

type FloatNode = Node<"float">;
type Vec3Node = Node<"vec3">;

/** Grid points along x, y and z. Their product is the particle count. */
export type LatticeSize = readonly [x: number, y: number, z: number];

export const LATTICE_SIZE: Readonly<Record<"desktop" | "mobile", LatticeSize>> = {
  desktop: [25, 20, 16], // 8,000
  mobile: [16, 13, 12], // 2,496
};

/** Radius around the origin that every state stays within. Used to frame the camera. */
export const FIELD_RADIUS = 3.2;

const TAU = Math.PI * 2;
/** Currents in the flowing state. Particles travel along these lanes. */
const LANE_COUNT = 36;
const GOLDEN_RATIO_CONJUGATE = 0.6180339887498949;

const LATTICE_EXTENT = vec3(5, 4, 3.2);

/** One hub (index 0) and seven agents on an orbit around it. */
const AGENT_COUNT = 7;
const CLUSTER_COUNT = AGENT_COUNT + 1;
const ARC_SEGMENTS = 28;

const CORE_RADIUS = 2;
const HALO_RADIUS = 3.1;
/** A ripple older than this has faded out. */
const RIPPLE_SECONDS = 2.5;
/** 4-bit weights have 16 levels, and so does the relief on the core. */
const QUANTIZATION_LEVELS = 16;

export function createNeuralFieldUniforms() {
  return {
    /** 0 = LATTICE, 1 = CLUSTERS, 2 = CORE. Fractions blend neighboring states. */
    uMorph: uniform(0),
    /** 0 holds every particle in place. 1 scatters the field. */
    uDispersion: uniform(0.06),
    /** 0 keeps the morph state. 1 turns the particles into slow currents. */
    uFlow: uniform(0),
    /** 1 stretches the lattice across the whole view. */
    uSpan: uniform(0),
    /** Overall brightness. */
    uIntensity: uniform(1),
    /** How strongly the pointer moves the particles. */
    uReactivity: uniform(1),
    /** 1 dims everything to the left of the reading edge. */
    uQuiet: uniform(0),
    /** Where text usually ends, -1 to 1 across the view. */
    uReadingEdge: uniform(0.1),
    /** Pointer from the center of the field, in half view sizes, y up. */
    uPointer: uniform(new Vector2()),
    /** How far the pointer moves in a second, in the same units. */
    uPointerVelocity: uniform(new Vector2()),
    /** 0 when the pointer is away, 1 when it is over the page. */
    uPointerStrength: uniform(0),
    /** Where the last ripple began, in the units of uPointer. */
    uRippleOrigin: uniform(new Vector2()),
    uRippleAge: uniform(RIPPLE_SECONDS),
    /** The part of the page in focus: center and half size, in the units of uPointer. */
    uFocusCenter: uniform(new Vector2()),
    uFocusHalfSize: uniform(new Vector2(1, 1)),
    uFocusStrength: uniform(0),
    uAccentColor: uniform(new Color()),
    /**
     * Accumulated rotation. Computing `time * speed` in the shader would make
     * the whole field jump whenever the speed slider moved.
     */
    uPhase: uniform(0),
    /** Turn and tilt of the field, in radians. */
    uYaw: uniform(0),
    uPitch: uniform(0.3),
    /** Screens scrolled down the page. */
    uScroll: uniform(0),
    /** Seconds of visible animation, so the field resumes where it paused. */
    uTime: uniform(0),
    /** Half the visible width and height at the origin, in world units. */
    uViewHalfSize: uniform(new Vector2(1, 1)),
  };
}

export type NeuralFieldUniforms = ReturnType<typeof createNeuralFieldUniforms>;

export interface NeuralField {
  readonly object: Group;
  readonly uniforms: NeuralFieldUniforms;
  readonly particleCount: number;
  /** Moves the clocks forward. Call once per rendered frame. */
  advance(deltaSeconds: number, rotationSpeed: number): void;
  /** Hides all but one part until the next `advance`, to build its shaders alone. */
  showOnly(part: "particles" | "arcs" | "halo"): void;
  dispose(): void;
}

/** Even points on a unit sphere from two random numbers in [0, 1). */
function randomDirection(u: FloatNode, v: FloatNode): Vec3Node {
  const y = u.mul(2).sub(1);
  const ring = y.mul(y).oneMinus().max(0).sqrt();
  const angle = v.mul(TAU);
  return vec3(cos(angle).mul(ring), y, sin(angle).mul(ring));
}

/** Rises and falls once as `t` goes from 0 to 1. */
function bump(t: FloatNode): FloatNode {
  return t.mul(t.oneMinus()).mul(4);
}

export function createNeuralField([nx, ny, nz]: LatticeSize): NeuralField {
  const uniforms = createNeuralFieldUniforms();
  const {
    uMorph,
    uDispersion,
    uFlow,
    uSpan,
    uIntensity,
    uReactivity,
    uQuiet,
    uReadingEdge,
    uPointer,
    uPointerVelocity,
    uPointerStrength,
    uRippleOrigin,
    uRippleAge,
    uFocusCenter,
    uFocusHalfSize,
    uFocusStrength,
    uAccentColor,
    uPhase,
    uYaw,
    uPitch,
    uScroll,
    uTime,
    uViewHalfSize,
  } = uniforms;
  const particleCount = nx * ny * nz;

  /* ---------------------------------------------------------------- shared */

  /** Rotates a point with the field and leans it toward the pointer. */
  const orient = (point: Vec3Node): Vec3Node => {
    const yaw = uYaw.add(uPointer.x.mul(uPointerStrength).mul(uReactivity).mul(0.22));
    const pitch = uPitch.sub(uPointer.y.mul(uPointerStrength).mul(uReactivity).mul(0.16));
    const cy = cos(yaw);
    const sy = sin(yaw);
    const cp = cos(pitch);
    const sp = sin(pitch);
    const x = point.x.mul(cy).add(point.z.mul(sy));
    const z = point.z.mul(cy).sub(point.x.mul(sy));
    return vec3(x, point.y.mul(cp).sub(z.mul(sp)), point.y.mul(sp).add(z.mul(cp)));
  };

  /** How much wider the view is at a depth than at the origin. */
  const viewScale = (z: FloatNode): FloatNode =>
    cameraPosition.z.sub(z).div(cameraPosition.z).max(0.05);

  /** 1 under the pointer, fading to 0 around it, whatever the depth of the point. */
  const pointerFalloff = (point: Vec3Node): FloatNode => {
    const offset = point.xy.div(viewScale(point.z)).sub(uPointer.mul(uViewHalfSize));
    return offset.dot(offset).mul(-1.8).exp().mul(uPointerStrength).mul(uReactivity);
  };

  /** Brightest where the ripple is passing right now. */
  const rippleRing = (point: Vec3Node): FloatNode => {
    const origin = uRippleOrigin.mul(uViewHalfSize);
    const distance = point.xy.div(viewScale(point.z)).sub(origin).length();
    const gap = distance.sub(uRippleAge.mul(5.5));
    const life = uRippleAge.div(RIPPLE_SECONDS).oneMinus().max(0);
    return gap.mul(gap).mul(-5).exp().mul(life.mul(life));
  };

  /** Parts for the pointer, drags along behind it, and rides over ripples. */
  const disturb = (point: Vec3Node): Vec3Node => {
    const falloff = pointerFalloff(point);
    const scale = viewScale(point.z);
    const offset = point.xy.sub(uPointer.mul(uViewHalfSize).mul(scale));
    const speed = uPointerVelocity.length().min(1.5);
    const push = falloff.mul(speed.mul(0.5).add(0.6));
    const drag = uPointerVelocity.mul(uViewHalfSize).mul(falloff).mul(0.11);
    const lift = rippleRing(point).mul(0.28);
    return point.add(vec3(offset.mul(push).add(drag), push.mul(0.5).add(lift)));
  };

  /** Center of a cluster before the field is oriented. Index 0 is the hub. */
  const clusterCenter = (index: FloatNode): Vec3Node => {
    const angle = index.mul(TAU / AGENT_COUNT).add(uPhase.mul(0.35));
    const radius = float(2.35).add(sin(index.mul(2.4)).mul(0.3));
    const height = sin(index.mul(1.9).add(uTime.mul(0.35))).mul(0.85);
    return vec3(cos(angle).mul(radius), height, sin(angle).mul(radius)).mul(step(0.5, index));
  };

  /* ------------------------------------------------------------- particles */

  const seedA = hash(instanceIndex);
  const seedB = hash(instanceIndex.add(100_003));
  const seedC = hash(instanceIndex.add(200_003));
  const seedD = hash(instanceIndex.add(300_007));
  const scatter = randomDirection(seedB, seedC);

  // State 0: an ordered grid with a query point drifting through it.
  const cell = vec3(
    float(instanceIndex.mod(nx)).div(nx - 1),
    float(instanceIndex.div(nx).mod(ny)).div(ny - 1),
    float(instanceIndex.div(nx * ny)).div(nz - 1),
  );
  // Stretched, it reaches past every edge of the view, so its sides never show.
  const latticeExtent = mix(
    LATTICE_EXTENT,
    vec3(uViewHalfSize.x.mul(2.7), uViewHalfSize.y.mul(2.7), 6),
    uSpan,
  );
  const latticePoint = cell.sub(0.5).mul(latticeExtent);
  const wander = vec3(
    sin(uTime.mul(0.31)),
    sin(uTime.mul(0.43).add(1.3)),
    cos(uTime.mul(0.37)),
  )
    .mul(latticeExtent)
    .mul(0.36);
  // Across the whole screen the pointer becomes the query.
  const query = mix(
    wander,
    vec3(uPointer.mul(uViewHalfSize), 0.6),
    uSpan.mul(uPointerStrength).mul(0.9),
  );
  const queryOffset = latticePoint.sub(query);
  const similarity = queryOffset.dot(queryOffset).mul(-1.15).exp();

  // State 1: a hub and its agents. Some particles orbit as rings.
  const clusterIndex = float(instanceIndex.mod(CLUSTER_COUNT));
  const isHub = step(0.5, clusterIndex).oneMinus();
  const isRing = step(0.68, seedD);
  const cloudRadius = mix(float(0.42), float(0.72), isHub);
  const cloudPoint = scatter.mul(seedA.pow(0.6)).mul(cloudRadius);
  const ringAngle = seedA.mul(TAU).add(uPhase.mul(1.6)).add(clusterIndex);
  const ringTilt = clusterIndex.mul(1.7).add(0.5);
  const ringRadius = cloudRadius.mul(1.35).add(seedB.sub(0.5).mul(0.05));
  const ringPoint = vec3(
    cos(ringAngle),
    sin(ringAngle).mul(sin(ringTilt)),
    sin(ringAngle).mul(cos(ringTilt)),
  ).mul(ringRadius);
  const clusterPoint = clusterCenter(clusterIndex).add(mix(cloudPoint, ringPoint, isRing));

  // State 2: a Fibonacci sphere whose harmonic relief snaps to 16 levels.
  const ordinal = float(instanceIndex);
  const coreY = ordinal.add(0.5).div(particleCount).mul(2).oneMinus();
  const coreRing = coreY.mul(coreY).oneMinus().max(0).sqrt();
  const coreAngle = fract(ordinal.mul(GOLDEN_RATIO_CONJUGATE)).mul(TAU);
  const coreNormal = vec3(cos(coreAngle).mul(coreRing), coreY, sin(coreAngle).mul(coreRing));
  const harmonic = cos(coreAngle.mul(4).add(uTime.mul(0.25)))
    .mul(coreRing.pow(4))
    .mul(0.55)
    .add(sin(coreY.mul(7).sub(uTime.mul(0.4))).mul(0.45));
  const relief = floor(harmonic.mul(0.5).add(0.5).mul(QUANTIZATION_LEVELS))
    .div(QUANTIZATION_LEVELS)
    .sub(0.5);
  const corePoint = coreNormal.mul(relief.mul(0.62).add(CORE_RADIUS));

  // Each particle leaves at its own moment, so the field pours between states.
  const delay = seedA.mul(0.45);
  const toClusters = smoothstep(delay, delay.add(0.55), uMorph.clamp(0, 1));
  const toCore = smoothstep(delay, delay.add(0.55), uMorph.sub(1).clamp(0, 1));
  const transit = bump(toClusters).add(bump(toCore));

  const restPoint = mix(mix(latticePoint, clusterPoint, toClusters), corePoint, toCore);
  const scatterAxis = mix(scatter, coreNormal, toCore);
  const scatterAmount = uDispersion.mul(seedD.pow(3).mul(2.4).add(0.04));
  const localPoint = restPoint
    .add(scatterAxis.mul(scatterAmount))
    .add(scatter.mul(transit).mul(0.35));
  const orientedPoint = orient(localPoint);

  // The flowing state: lanes at different depths, each drifting to the right.
  // Lanes are placed by share of the view, so they fill a screen of any shape.
  const laneIndex = float(instanceIndex.mod(LANE_COUNT));
  const laneSeed = hash(instanceIndex.mod(LANE_COUNT).add(400_009));
  const laneDepth = laneSeed.mul(-8).add(1).add(seedB.sub(0.5).mul(0.7));
  const laneScale = viewScale(laneDepth);
  const along = fract(seedA.add(uTime.mul(laneSeed.mul(0.007).add(0.006)))).mul(2).sub(1);
  const laneY = fract(
    laneIndex.add(0.5).div(LANE_COUNT).add(uScroll.mul(0.05).div(laneScale)),
  )
    .mul(2)
    .sub(1);
  const flowX = along.mul(uViewHalfSize.x).mul(laneScale).mul(1.15);
  const bend = sin(flowX.mul(0.42).add(laneIndex.mul(0.21)).add(uTime.mul(0.12)))
    .mul(0.6)
    .add(sin(flowX.mul(0.95).sub(uTime.mul(0.09)).add(laneSeed.mul(TAU))).mul(0.2));
  const flowPoint = vec3(
    flowX,
    laneY.mul(uViewHalfSize.y.mul(laneScale).mul(1.1).add(0.9)).add(bend).add(seedC.sub(0.5).mul(0.16)),
    laneDepth,
  );
  // Brightness travels along each lane, which is what makes the drift readable.
  const crest = smoothstep(
    0.55,
    1,
    sin(flowX.mul(0.55).sub(uTime.mul(0.5)).add(laneSeed.mul(TAU * 3))),
  );

  const toFlow = smoothstep(delay, delay.add(0.55), uFlow);
  const calmPoint = mix(orientedPoint, flowPoint, toFlow);
  const worldPoint = disturb(calmPoint);

  const toCamera = cameraPosition.sub(orientedPoint).normalize();
  const fresnel = orient(coreNormal).dot(toCamera).abs().oneMinus().pow(2.5);
  const nearness = smoothstep(-3.6, 3.6, orientedPoint.z);
  const contact = pointerFalloff(calmPoint).mul(uPointerVelocity.length().min(1).add(0.35));
  const ring = rippleRing(calmPoint);
  const focusOffset = calmPoint.xy
    .div(viewScale(calmPoint.z))
    .div(uViewHalfSize)
    .sub(uFocusCenter)
    .abs()
    .div(uFocusHalfSize);
  const focus = smoothstep(1.08, 0.94, focusOffset.x)
    .mul(smoothstep(1.08, 0.94, focusOffset.y))
    .mul(uFocusStrength);

  const latticeGlow = similarity.mul(2.6).add(0.2);
  const clusterGlow = mix(float(0.42), float(0.6), isRing).add(isHub.mul(0.1));
  const coreGlow = fresnel.mul(1.1).add(0.14);
  const stateGlow = mix(mix(latticeGlow, clusterGlow, toClusters), coreGlow, toCore)
    .mul(nearness.mul(0.75).add(0.35))
    .add(transit.mul(0.08));
  const flowGlow = crest.mul(0.62).add(0.2).mul(smoothstep(-8.5, 1, laneDepth).mul(0.7).add(0.3));
  // Particles behind a paragraph stay faint. The free side of the page keeps them.
  const across = calmPoint.x.div(viewScale(calmPoint.z)).div(uViewHalfSize.x);
  const hush = mix(
    float(1),
    mix(float(0.34), float(1), smoothstep(uReadingEdge, uReadingEdge.add(0.6), across)),
    uQuiet,
  );
  const glow = mix(stateGlow, flowGlow, toFlow)
    .mul(focus.mul(0.9).add(1))
    .mul(hush)
    .add(contact.mul(0.35))
    .add(ring.mul(0.5))
    .mul(uIntensity);

  const stateAccent = mix(
    mix(similarity.mul(1.4).clamp(0, 1), mix(float(0.35), float(1), isRing), toClusters),
    float(0.55).add(fresnel.mul(0.45)),
    toCore,
  );
  const accentShare = mix(stateAccent, crest.mul(0.75).add(0.1), toFlow)
    .add(contact.mul(0.6))
    .add(ring.mul(0.8))
    .add(focus.mul(0.3))
    .clamp(0, 1);
  const stateSize = mix(
    mix(similarity.mul(0.035).add(0.034), float(0.04), toClusters),
    float(0.042),
    toCore,
  );
  // Far lanes would shrink below a pixel, so their particles grow with distance.
  const size = mix(stateSize, laneScale.mul(0.032), toFlow).mul(seedB.mul(0.4).add(0.8));

  const particleColor = varying(mix(vec3(0.72, 0.79, 0.88), uAccentColor, accentShare));
  const particleGlow = varying(glow);
  const disc = smoothstep(0.5, 0.12, uv().sub(0.5).length());

  const quad = new PlaneGeometry(1, 1);
  const particleGeometry = new InstancedBufferGeometry();
  particleGeometry.setIndex(quad.getIndex());
  particleGeometry.setAttribute("position", quad.getAttribute("position"));
  particleGeometry.setAttribute("uv", quad.getAttribute("uv"));
  particleGeometry.instanceCount = particleCount;

  const particleMaterial = new SpriteNodeMaterial();
  particleMaterial.positionNode = worldPoint;
  particleMaterial.scaleNode = size;
  particleMaterial.colorNode = particleColor;
  particleMaterial.opacityNode = disc.mul(particleGlow);
  particleMaterial.blending = AdditiveBlending;
  particleMaterial.depthTest = false;
  particleMaterial.depthWrite = false;

  const particles = new Mesh(particleGeometry, particleMaterial);

  /* ------------------------------------------------------------------ arcs */

  // Each vertex stores (from cluster, to cluster, position along the arc).
  const arcs: (readonly [from: number, to: number])[] = [];
  for (let agent = 1; agent <= AGENT_COUNT; agent++) {
    arcs.push([0, agent], [agent, (agent % AGENT_COUNT) + 1]);
  }
  const arcVertices = new Float32Array(arcs.length * ARC_SEGMENTS * 2 * 3);
  let cursor = 0;
  for (const [from, to] of arcs) {
    for (let segment = 0; segment < ARC_SEGMENTS; segment++) {
      arcVertices.set(
        [from, to, segment / ARC_SEGMENTS, from, to, (segment + 1) / ARC_SEGMENTS],
        cursor,
      );
      cursor += 6;
    }
  }
  const arcGeometry = new BufferGeometry();
  arcGeometry.setAttribute("position", new BufferAttribute(arcVertices, 3));

  const arcFrom = positionGeometry.x;
  const arcTo = positionGeometry.y;
  const arcT = positionGeometry.z;
  const arcStart = clusterCenter(arcFrom);
  const arcEnd = clusterCenter(arcTo);
  const arcControl = arcStart.add(arcEnd).mul(0.62).add(vec3(0, 0.7, 0));
  const arcPoint = mix(
    mix(arcStart, arcControl, arcT),
    mix(arcControl, arcEnd, arcT),
    arcT,
  );
  const pulseOffset = hash(arcFrom.mul(11).add(arcTo).toUint());
  const pulseHead = fract(uTime.mul(0.22).add(pulseOffset));
  const pulseDistance = varying(arcT.sub(pulseHead).abs());
  const pulse = pulseDistance.mul(pulseDistance).mul(-160).exp();
  const arcFade = varying(bump(arcT).mul(0.6).add(0.4));
  /** Lines and halo belong to the states, so they go when the currents come. */
  const stateWeight = smoothstep(0.5, 0, uFlow).mul(uIntensity);
  const clustersWeight = smoothstep(0.45, 0.95, uMorph.sub(1).abs().oneMinus());

  const arcMaterial = new LineBasicNodeMaterial();
  arcMaterial.positionNode = disturb(orient(arcPoint));
  arcMaterial.colorNode = uAccentColor;
  arcMaterial.opacityNode = pulse.mul(0.85).add(0.2)
    .mul(arcFade)
    .mul(clustersWeight)
    .mul(stateWeight);
  arcMaterial.transparent = true;
  arcMaterial.blending = AdditiveBlending;
  arcMaterial.depthTest = false;
  arcMaterial.depthWrite = false;

  const arcLines = new LineSegments(arcGeometry, arcMaterial);

  /* ------------------------------------------------------------------ halo */

  // How far each view ray passes from the center. The glow peaks at the limb of
  // the core and fades both ways, so the shell never shows a hard edge.
  const haloFacing = normalWorld.dot(cameraPosition.sub(positionWorld).normalize());
  const rayDistance = haloFacing.mul(haloFacing).oneMinus().max(0).sqrt().mul(HALO_RADIUS);
  const coreWeight = smoothstep(0.35, 1, uMorph.sub(1));
  const haloGlow = rayDistance
    .sub(CORE_RADIUS)
    .abs()
    .mul(-3.4)
    .exp()
    .mul(smoothstep(HALO_RADIUS, 2.3, rayDistance))
    .mul(coreWeight)
    .mul(uDispersion.mul(0.6).oneMinus());

  const haloGeometry = new SphereGeometry(HALO_RADIUS, 48, 32);
  const haloMaterial = new MeshBasicNodeMaterial();
  haloMaterial.colorNode = uAccentColor;
  haloMaterial.opacityNode = haloGlow.mul(0.3).mul(stateWeight);
  haloMaterial.transparent = true;
  haloMaterial.blending = AdditiveBlending;
  haloMaterial.depthTest = false;
  haloMaterial.depthWrite = false;

  const halo = new Mesh(haloGeometry, haloMaterial);

  /* ---------------------------------------------------------------- object */

  const object = new Group();
  for (const child of [halo, arcLines, particles]) {
    // Vertices are placed on the GPU, so CPU bounding volumes mean nothing.
    child.frustumCulled = false;
    object.add(child);
  }

  return {
    object,
    uniforms,
    particleCount,
    advance(deltaSeconds, rotationSpeed) {
      uTime.value += deltaSeconds;
      uPhase.value += deltaSeconds * rotationSpeed;
      uRippleAge.value = Math.min(RIPPLE_SECONDS, uRippleAge.value + deltaSeconds);
      // Skip whole draw calls for the parts that have faded out.
      const hasState = uFlow.value < 0.5;
      particles.visible = true;
      arcLines.visible = hasState && Math.abs(uMorph.value - 1) < 0.55;
      halo.visible = hasState && uMorph.value > 1.35;
    },
    showOnly(part) {
      particles.visible = part === "particles";
      arcLines.visible = part === "arcs";
      halo.visible = part === "halo";
    },
    dispose() {
      quad.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      arcGeometry.dispose();
      arcMaterial.dispose();
      haloGeometry.dispose();
      haloMaterial.dispose();
      object.clear();
    },
  };
}
