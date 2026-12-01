import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FIXED_STEP_S,
  MAX_FIXED_STEPS,
  MAX_SURGE_FOV_BOOST,
  addCameraTrauma,
  consumeFixedSteps,
  createGameFeelState,
  resetGameFeel,
  stepGameFeelVisuals,
  triggerHitStop,
  triggerPumpCallout,
} from '../src/physics/game-feel.js';

test('consumeFixedSteps runs deterministic 60 Hz ticks, clamps frame stalls, and honors hit-stop freeze', () => {
  const gf = createGameFeelState();

  // Half a step accumulates without stepping
  const half = consumeFixedSteps(gf, FIXED_STEP_S * 0.5);
  assert.equal(half.steps, 0);
  assert.equal(half.frozen, false);
  assert(half.alpha > 0.49 && half.alpha < 0.51);

  // Another half step completes exactly 1 deterministic tick
  const full = consumeFixedSteps(gf, FIXED_STEP_S * 0.5);
  assert.equal(full.steps, 1);
  assert.equal(full.stepDt, FIXED_STEP_S);

  // Huge tab-resume stall is clamped to MAX_FIXED_STEPS (no spiral of death)
  const stall = consumeFixedSteps(gf, 5.0);
  assert.equal(stall.steps, MAX_FIXED_STEPS);

  // Hit-stop freezes simulation ticks until the impact duration expires
  triggerHitStop(gf, 0.06, false);
  const frozenTick = consumeFixedSteps(gf, 0.04);
  assert.equal(frozenTick.steps, 0);
  assert.equal(frozenTick.frozen, true);
  assert(gf.hitStopS > 0.015 && gf.hitStopS < 0.025);

  // Once hit-stop finishes, simulation resumes cleanly
  consumeFixedSteps(gf, 0.03);
  const resumed = consumeFixedSteps(gf, FIXED_STEP_S);
  assert.equal(resumed.steps, 1);
  assert.equal(resumed.frozen, false);
});

test('camera trauma shake and dynamic surge FOV decay cleanly and respect reduced motion', () => {
  const gf = createGameFeelState();

  addCameraTrauma(gf, 0.7, false);
  stepGameFeelVisuals(gf, { dt: 0.016, slipSpeedMs: 2.5, pullKgf: 4.0, running: true, reduceMotion: false });
  assert(Math.hypot(gf.shakeX, gf.shakeY) > 0.05, 'expected non-zero trauma^2 shake');
  assert(gf.fovOffset > 0 && gf.fovOffset <= MAX_SURGE_FOV_BOOST, `unexpected fovOffset: ${gf.fovOffset}`);

  // When surge ends, trauma & FOV decay smoothly back to zero
  for (let i = 0; i < 120; i++) {
    stepGameFeelVisuals(gf, { dt: 1 / 60, slipSpeedMs: 0, pullKgf: 0, running: false, reduceMotion: false });
  }
  assert.equal(gf.trauma, 0);
  assert.equal(gf.shakeX, 0);
  assert.equal(gf.shakeY, 0);
  assert(gf.fovOffset < 0.02);

  // Reduced motion disables shake, hit-stop, and FOV punch completely
  assert.equal(triggerHitStop(gf, 0.08, true), 0);
  assert.equal(addCameraTrauma(gf, 0.9, true), 0);
  stepGameFeelVisuals(gf, { dt: 0.016, slipSpeedMs: 3.0, pullKgf: 5.0, running: true, reduceMotion: true });
  assert.equal(gf.shakeX, 0);
  assert.equal(gf.shakeY, 0);
  assert.equal(gf.fovOffset, 0);
});

test('triggerPumpCallout tracks combo count and decays cleanly; resetGameFeel clears all fields', () => {
  const gf = createGameFeelState();
  triggerPumpCallout(gf, 2, 1.0);
  assert.equal(gf.pumpCalloutCount, 2);
  assert.equal(gf.pumpCalloutTimer, 1.0);

  stepGameFeelVisuals(gf, { dt: 0.25 });
  assert(Math.abs(gf.pumpCalloutTimer - 0.75) < 1e-9);

  resetGameFeel(gf);
  assert.equal(gf.pumpCalloutTimer, 0);
  assert.equal(gf.pumpCalloutCount, 0);
  assert.equal(gf.trauma, 0);
  assert.equal(gf.hitStopS, 0);
});
