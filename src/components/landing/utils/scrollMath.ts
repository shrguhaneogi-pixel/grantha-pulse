export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface CameraKeyframeState {
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
  sanctuaryMix: number;
  exteriorMix: number;
}

/** Threshold below which the Sun & Moon toggles remain visible and interactive. */
export const TOGGLE_VISIBLE_THRESHOLD = 0.03;

/** Clamp a numeric value to [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Linear interpolation. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Cubic Hermite smoothstep from edge0 to edge1. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Quintic smootherstep for cinema camera eases. */
export function smootherstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Frame-rate-independent exponential damping factor. */
export function dampFactor(lambda: number, dt: number): number {
  return 1 - Math.exp(-Math.max(0, lambda) * Math.max(0, dt));
}

/** Damp a scalar toward target using frame-rate-independent exponential decay. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, dampFactor(lambda, dt));
}

/** Determine whether the Sun/Moon toggles should be visible and interactive. */
export function areCelestialTogglesVisible(scrollProgress: number): boolean {
  return scrollProgress < TOGGLE_VISIBLE_THRESHOLD;
}

/** Normalize raw scroll metrics into [0, 1]. */
export function computeScrollProgress(
  scrollY: number,
  scrollHeight: number,
  viewportHeight: number,
): number {
  const maxScroll = Math.max(1, scrollHeight - viewportHeight);
  return clamp(scrollY / maxScroll, 0, 1);
}

/**
 * Compute continuous camera state across the 400vh scroll journey:
 * - 0% -> 44%: Dignified push-in toward the towering India Gate archway.
 * - 44% -> 70%: Glide straight through the dark coffered interior arch threshold.
 * - 70% -> 100%: Emerge into the quiet sanctuary chamber framing the marble pedestal
 *                and floating GranthaPulse book.
 */
export function evaluateJourneyCamera(
  rawProgress: number,
  isNarrowViewport = false,
  viewportAspect?: number,
): CameraKeyframeState {
  const p = clamp(rawProgress, 0, 1);
  // Pull back on portrait/mobile screens so the full monument width (terrace ±7.6 units) fits unclipped
  const portraitStartZ =
    viewportAspect && viewportAspect > 0 && viewportAspect < 1
      ? clamp(8.4 / (Math.tan((38 * Math.PI) / 360) * viewportAspect), 38.5, 64)
      : 38.5;
  const startZ = isNarrowViewport ? portraitStartZ : 30.5;
  const startY = isNarrowViewport ? 5.9 : 5.3;

  // Sanctuary pedestal sits at z = -22.0, book center at y = 2.55
  if (p <= 0.44) {
    const t = smootherstep(0, 0.44, p);
    return {
      position: {
        x: 0,
        y: lerp(startY, 3.85, t),
        z: lerp(startZ, 5.2, t),
      },
      target: {
        x: 0,
        y: lerp(5.4, 3.9, t),
        z: lerp(0, -3.5, t),
      },
      fov: 38,
      sanctuaryMix: 0,
      exteriorMix: 1,
    };
  }

  if (p <= 0.7) {
    const t = smoothstep(0.44, 0.7, p);
    return {
      position: {
        x: 0,
        y: lerp(3.85, 3.0, t),
        z: lerp(5.2, -9.8, t),
      },
      target: {
        x: 0,
        y: lerp(3.9, 2.55, t),
        z: lerp(-3.5, -22.0, t),
      },
      fov: lerp(38, 40.5, Math.sin(t * Math.PI)),
      sanctuaryMix: smoothstep(0.52, 0.7, p),
      exteriorMix: 1 - smoothstep(0.46, 0.62, p),
    };
  }

  const t = smootherstep(0.7, 1.0, p);
  const endZ = isNarrowViewport ? -14.2 : -15.35;
  const endY = isNarrowViewport ? 3.55 : 3.35;
  return {
    position: {
      x: 0,
      y: lerp(3.0, endY, t),
      z: lerp(-9.8, endZ, t),
    },
    target: {
      x: 0,
      y: lerp(2.55, 2.22, t),
      z: -22.0,
    },
    fov: 38,
    sanctuaryMix: 1,
    exteriorMix: 0,
  };
}

/**
 * Velocity-driven liquid glass stretch deformation.
 * Subtle elastic squash/stretch along the pointer travel axis.
 */
export function computeCursorStretch(
  vx: number,
  vy: number,
  isExpanded: boolean,
): { scaleX: number; scaleY: number; angleDeg: number } {
  const speed = Math.hypot(vx, vy);
  if (speed < 1.5 || isExpanded) {
    const dampStretch = Math.min(0.06, speed * 0.0025);
    return {
      scaleX: 1 + dampStretch,
      scaleY: 1 - dampStretch * 0.55,
      angleDeg: speed < 1.5 ? 0 : (Math.atan2(vy, vx) * 180) / Math.PI,
    };
  }
  const stretch = Math.min(0.28, speed * 0.0085);
  return {
    scaleX: 1 + stretch,
    scaleY: 1 / (1 + stretch * 0.62),
    angleDeg: (Math.atan2(vy, vx) * 180) / Math.PI,
  };
}
