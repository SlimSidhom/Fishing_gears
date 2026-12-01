/**
 * Pure, DOM-free game-feel & fixed-timestep utilities following game-development best practices:
 *  - Deterministic 60 Hz fixed-timestep accumulator with spiral-of-death clamping
 *  - Impact hit-stop (brief simulation freeze on strike / snap / landing)
 *  - Trauma-squared (trauma^2) decaying camera micro-shake (respects reduced motion)
 *  - Smooth dynamic FOV surge punch for high-speed runs
 */

export const FIXED_STEP_S = 1 / 60;
export const MAX_FRAME_DT_S = 0.25;
export const MAX_FIXED_STEPS = 8;
export const BASE_CAMERA_FOV = 30;
export const MAX_SURGE_FOV_BOOST = 2.8;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function finiteOr(v, fallback) {
  return Number.isFinite(v) ? v : fallback;
}

/**
 * Creates mutable state for fixed-timestep accumulation, hit-stop, camera trauma shake, and FOV punch.
 */
export function createGameFeelState() {
  return {
    acc: 0,
    hitStopS: 0,
    trauma: 0,
    shakeTime: 0,
    shakeX: 0,
    shakeY: 0,
    shakeRoll: 0,
    fovOffset: 0,
    pumpCalloutTimer: 0,
    pumpCalloutCount: 0,
  };
}

export function resetGameFeel(gf) {
  gf.acc = 0;
  gf.hitStopS = 0;
  gf.trauma = 0;
  gf.shakeTime = 0;
  gf.shakeX = 0;
  gf.shakeY = 0;
  gf.shakeRoll = 0;
  gf.fovOffset = 0;
  gf.pumpCalloutTimer = 0;
  gf.pumpCalloutCount = 0;
  return gf;
}

/**
 * Adds trauma in [0, 1] for decaying trauma^2 camera micro-shake.
 */
export function addCameraTrauma(gf, amount, reduceMotion = false) {
  if (reduceMotion) return gf.trauma;
  const add = Math.max(0, finiteOr(amount, 0));
  gf.trauma = clamp(gf.trauma + add, 0, 1);
  return gf.trauma;
}

/**
 * Triggers a crisp hit-stop freeze (clamped to <= 0.12 s so controls always stay snappy).
 */
export function triggerHitStop(gf, durationS, reduceMotion = false) {
  if (reduceMotion) return 0;
  const dur = clamp(finiteOr(durationS, 0), 0, 0.12);
  gf.hitStopS = Math.max(gf.hitStopS, dur);
  return gf.hitStopS;
}

/**
 * Triggers the same-frame visual callout timer for a clean Lift -> Drop & Reel pump combo.
 */
export function triggerPumpCallout(gf, pumpCount, durationS = 1.35) {
  gf.pumpCalloutCount = Math.max(1, Math.round(finiteOr(pumpCount, 1)));
  gf.pumpCalloutTimer = Math.max(0.2, finiteOr(durationS, 1.35));
  return gf;
}

/**
 * Advances the fixed-timestep accumulator with spiral-of-death clamping and hit-stop freeze support.
 * Returns how many fixed ticks of FIXED_STEP_S to run this frame, plus interpolation alpha in [0, 1).
 */
export function consumeFixedSteps(gf, rawDtS) {
  const clampedDt = clamp(finiteOr(rawDtS, 0), 0, MAX_FRAME_DT_S);
  if (clampedDt <= 0) {
    return { steps: 0, stepDt: FIXED_STEP_S, simDt: 0, alpha: gf.acc / FIXED_STEP_S, frozen: gf.hitStopS > 0 };
  }
  if (gf.hitStopS > 0) {
    gf.hitStopS = Math.max(0, gf.hitStopS - clampedDt);
    return { steps: 0, stepDt: FIXED_STEP_S, simDt: 0, alpha: gf.acc / FIXED_STEP_S, frozen: true };
  }
  gf.acc = Math.min(gf.acc + clampedDt, FIXED_STEP_S * MAX_FIXED_STEPS);
  const steps = Math.floor(gf.acc / FIXED_STEP_S);
  gf.acc -= steps * FIXED_STEP_S;
  return {
    steps,
    stepDt: FIXED_STEP_S,
    simDt: steps * FIXED_STEP_S,
    alpha: gf.acc / FIXED_STEP_S,
    frozen: false,
  };
}

/**
 * Advances decaying trauma^2 camera shake, subtle surge FOV punch, and pump callout decay.
 * Zero allocations; mutates `gf` in-place.
 */
export function stepGameFeelVisuals(gf, {
  dt = 0,
  slipSpeedMs = 0,
  pullKgf = 0,
  running = false,
  reduceMotion = false,
} = {}) {
  const safeDt = clamp(finiteOr(dt, 0), 0, MAX_FRAME_DT_S);
  if (gf.pumpCalloutTimer > 0) {
    gf.pumpCalloutTimer = Math.max(0, gf.pumpCalloutTimer - safeDt);
  }

  if (reduceMotion) {
    gf.trauma = 0;
    gf.shakeX = 0;
    gf.shakeY = 0;
    gf.shakeRoll = 0;
    gf.fovOffset = 0;
    return gf;
  }

  // Subtle continuous line-rumble floor when ATD drag screams on a hard run
  const slipFloor = running && slipSpeedMs > 0.25
    ? clamp(0.10 + slipSpeedMs * 0.06 + pullKgf * 0.025, 0, 0.34)
    : 0;
  if (slipFloor > gf.trauma) {
    gf.trauma = Math.min(slipFloor, gf.trauma + safeDt * 1.8);
  }

  // Smooth exponential decay (crisp ~0.55 s settle after an impact impulse)
  const decay = 1.65;
  gf.trauma = Math.max(0, gf.trauma - decay * safeDt);
  gf.shakeTime += safeDt;

  const mag = gf.trauma * gf.trauma;
  if (mag === 0) {
    gf.shakeX = 0;
    gf.shakeY = 0;
    gf.shakeRoll = 0;
  } else {
    const t = gf.shakeTime;
    // Multi-harmonic organic vibration (no Math.random jitter)
    gf.shakeX = mag * (Math.sin(t * 47.3) * 0.65 + Math.sin(t * 79.1 + 1.1) * 0.35);
    gf.shakeY = mag * (Math.cos(t * 53.7 + 0.4) * 0.65 + Math.sin(t * 89.3 + 2.2) * 0.35);
    gf.shakeRoll = mag * 0.012 * Math.sin(t * 41.9 + 0.7);
  }

  // Subtle camera FOV widening during high-speed runs for heightened speed sensation
  const targetFovBoost = running
    ? clamp((slipSpeedMs * 0.55 + Math.max(0, pullKgf - 1.0) * 0.28), 0, MAX_SURGE_FOV_BOOST)
    : 0;
  const blend = 1 - Math.exp(-safeDt * 4.5);
  gf.fovOffset += (targetFovBoost - gf.fovOffset) * blend;

  return gf;
}
