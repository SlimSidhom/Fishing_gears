import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  DEFAULT_REEL_ID,
  REEL_CATALOG,
  REEL_IDS,
  STELLA_SCHEMATIC_URL,
  getReelMeta,
  isValidReelId,
  resolveReelId,
} from '../src/reels/catalog.js';
import { pickupPerTurnCm } from '../src/physics/kinematics.js';
import {
  SPECIES_LIMITS,
  beginFightSurge,
  createFightChallenge,
  enterFightRest,
  isTunaSpecies,
  stepFightChallenge,
} from '../src/physics/fight-challenge.js';
import { computeRodCurve } from '../src/physics/rod-bend.js';
import { computeTensionState, evaluateFightVerdict } from '../src/ui/gamification.js';

test('REEL_CATALOG exposes Emeraldas Air and Shimano Stella SW 14000XG (STL-SW14000XG)', () => {
  assert.deepEqual([...REEL_IDS], ['emeraldas-air', 'stella-sw-14000xg']);
  assert.equal(Object.keys(REEL_CATALOG).length, 2);
  assert.equal(DEFAULT_REEL_ID, 'emeraldas-air');
  assert.equal(isValidReelId('emeraldas-air'), true);
  assert.equal(isValidReelId('stella-sw-14000xg'), true);
  assert.equal(isValidReelId('stella-sw-20000'), true);
  assert.equal(resolveReelId('stella-sw-20000'), 'stella-sw-14000xg');
  assert.equal(isValidReelId('unknown-reel'), false);
  assert.equal(getReelMeta('unknown-reel').id, 'emeraldas-air');

  const stella = getReelMeta('stella-sw-14000xg');
  assert.equal(stella.brand, 'Shimano');
  assert.equal(stella.model, 'Stella SW 14000XG');
  assert.equal(stella.maxDragKg, 25);
  assert.equal(stella.lineCapM, 300);
  assert.equal(stella.castToStrike, true);
  assert.equal(stella.schematicUrl, STELLA_SCHEMATIC_URL);
  assert.deepEqual([...stella.species], ['tuna40', 'tuna80', 'tuna120']);
  assert.equal(stella.defaultSpecies, 'tuna80');
  assert.equal(stella.rodStyle, 'tuna-casting');
});

test('Stella SW 14000XG source defines 53 unique parts, 11 strip steps, and exact 134 cm/turn retrieve', () => {
  const src = readFileSync(new URL('../src/reels/stella-sw-14000xg.js', import.meta.url), 'utf8');
  const partIds = Array.from(src.matchAll(/\b(?:def|washer)\('([a-zA-Z0-9_]+)'/g), (m) => m[1]);
  const uniquePartIds = [...new Set(partIds)];
  assert.equal(uniquePartIds.length, 53, 'stella-sw-14000xg.js should define 53 unique parts');

  const stripBlock = src.match(/export const STELLA_STRIP_STEPS = \[([\s\S]*?)\r?\n\];/);
  assert.ok(stripBlock, 'STELLA_STRIP_STEPS block should be present');
  const stepCount = Array.from(stripBlock[1].matchAll(/\{\s*t:\s*'/g)).length;
  assert.equal(stepCount, 11, 'Stella SW 14000XG should have 11 strip-down steps');

  // Verify official 6.2:1 XG full-spool pickup equals 134.0 cm per handle turn
  const gearRatio = 6.2;
  const fullRadiusCm = 134 / (2 * Math.PI * gearRatio);
  const pickup = pickupPerTurnCm(gearRatio, fullRadiusCm);
  assert.ok(Math.abs(pickup - 134.0) < 0.01, `Expected 134.0 cm/turn pickup, got ${pickup}`);
});

test('40 / 80 / 120 kg Red Tuna alternates horizontal runs & vertical dives then exhausts into boatside death-circles', () => {
  assert.equal(isTunaSpecies('tuna40'), true);
  assert.equal(isTunaSpecies('tuna80'), true);
  assert.equal(isTunaSpecies('tuna120'), true);
  assert.equal(isTunaSpecies('bass'), false);

  assert.ok(SPECIES_LIMITS.tuna40.safeDragMaxKgf < SPECIES_LIMITS.tuna80.safeDragMaxKgf);
  assert.ok(SPECIES_LIMITS.tuna80.safeDragMaxKgf < SPECIES_LIMITS.tuna120.safeDragMaxKgf);

  // 40 kg Red Tuna: 2 violent runs (Run 1 = horizontal, Run 2 = vertical dive) -> exhausted circling!
  const ch40 = createFightChallenge();
  beginFightSurge(ch40, 35, 'tuna40');
  assert.equal(ch40.tunaMode, 'horizontal');
  assert.equal(ch40.tunaRunIndex, 1);

  stepFightChallenge(ch40, {
    species: 'tuna40',
    pullKgf: 14.0,
    dragLimitKgf: 11.0,
    slipSpeedMs: 2.8,
    fishDistM: 38.0,
    lineLeftM: 220,
    reeling: false,
    running: true,
    rodPitchDeg: 45,
    rodPitchVelDegS: 0,
  }, 1.0);
  assert.equal(ch40.warningCode, 'tuna-horizontal');

  enterFightRest(ch40, 'tuna40');
  assert.equal(ch40.phase, 'rest');
  assert.equal(ch40.tunaExhausted, false);

  // Run 2 -> steep Vertical Sounding Dive!
  beginFightSurge(ch40, 34, 'tuna40');
  assert.equal(ch40.tunaMode, 'dive');
  assert.equal(ch40.tunaRunIndex, 2);

  const depthBeforeDive = ch40.tunaDepthM;
  for (let i = 0; i < 6; i++) {
    stepFightChallenge(ch40, {
      species: 'tuna40',
      pullKgf: 13.5,
      dragLimitKgf: 11.0,
      slipSpeedMs: 2.2,
      fishDistM: 36.0,
      lineLeftM: 210,
      reeling: false,
      running: true,
      rodPitchDeg: 46,
      rodPitchVelDegS: 0,
    }, 0.5);
  }
  assert.equal(ch40.warningCode, 'tuna-dive');
  assert.ok(ch40.tunaDepthM > depthBeforeDive + 12, `Expected steep dive depth increase, got ${ch40.tunaDepthM}`);

  // After Run 2 on 40 kg Red Tuna -> enters Exhausted Boatside Death-Circles!
  enterFightRest(ch40, 'tuna40');
  assert.equal(ch40.tunaExhausted, true);
  assert.equal(ch40.phase, 'circling');
  assert.equal(ch40.tunaMode, 'circling');

  const phase0 = ch40.tunaCirclePhase;
  const circleStep = stepFightChallenge(ch40, {
    species: 'tuna40',
    pullKgf: 4.5,
    dragLimitKgf: 11.0,
    slipSpeedMs: 0,
    fishDistM: 20.0,
    lineLeftM: 230,
    reeling: true,
    running: false,
    rodPitchDeg: 42,
    rodPitchVelDegS: 0,
  }, 1.2);
  assert.equal(circleStep.triggerNextSurge, false, 'Circling tuna should stay in circles during initial pump window');
  assert.equal(ch40.warningCode, 'tuna-circling');
  assert.ok(ch40.tunaCirclePhase > phase0 + 1.0, 'Death-circle orbit phase should advance smoothly');

  // After circling beneath the rod for ~5 s, the exhausted tuna telegraphs & launches a lower-intensity boatside rush!
  let rush1Triggered = false;
  for (let i = 0; i < 12; i++) {
    const step = stepFightChallenge(ch40, {
      species: 'tuna40',
      pullKgf: 4.5,
      dragLimitKgf: 11.0,
      slipSpeedMs: 0,
      fishDistM: 14.0,
      lineLeftM: 235,
      reeling: false,
      running: false,
      rodPitchDeg: 44,
      rodPitchVelDegS: 0,
    }, 0.5);
    if (step.triggerNextSurge) {
      rush1Triggered = true;
      break;
    }
  }
  assert.equal(rush1Triggered, true, 'Circling tuna should launch a shorter lower-intensity boatside rush');
  assert.equal(ch40.tunaMode, 'circle-rush');
  assert.equal(ch40.tunaCircleRushes, 1);
  assert.ok(ch40.tunaRushScale < 0.65 && ch40.tunaRushScale > 0.35, `Expected reduced boatside rush scale, got ${ch40.tunaRushScale}`);

  // Once the short boatside rush ends, the tuna returns cleanly to circling, and after its 2nd rush it is fully spent
  enterFightRest(ch40, 'tuna40');
  assert.equal(ch40.phase, 'circling');
  beginFightSurge(ch40, 10.0, 'tuna40');
  assert.equal(ch40.tunaCircleRushes, 2);
  assert.ok(ch40.tunaRushScale < 0.52, 'Second boatside rush should be even gentler than the first');
  enterFightRest(ch40, 'tuna40');
  assert.equal(ch40.phase, 'circling');

  let extraRushAfterSpent = false;
  for (let i = 0; i < 16; i++) {
    const step = stepFightChallenge(ch40, {
      species: 'tuna40',
      pullKgf: 4.0,
      dragLimitKgf: 11.0,
      slipSpeedMs: 0,
      fishDistM: 8.0,
      lineLeftM: 240,
      reeling: false,
      running: false,
      rodPitchDeg: 44,
      rodPitchVelDegS: 0,
    }, 0.5);
    if (step.triggerNextSurge) extraRushAfterSpent = true;
  }
  assert.equal(extraRushAfterSpent, false, 'Once boatside rushes are spent, tuna remains in steady death-circles');

  // Tension meter & verdict for 120 kg Red Tuna
  const tension = computeTensionState({
    species: 'tuna120',
    pullKgf: 23.0,
    dragLimitKgf: 17.0,
    slipSpeedMs: 3.6,
    lineLeftM: 180,
  });
  assert.equal(tension.code, 'drag-screaming');

  const verdict = evaluateFightVerdict({
    species: 'tuna120',
    peakPull: 24.5,
    dragSetting: 17.0,
    netOut: -28,
    grossOut: 16.5,
    status: 'Landed',
    fishDistM: 0.4,
  });
  assert.equal(verdict.tone, 'win');
  assert.equal(verdict.badgeId, 'tuna-slayer');
});

test('Offshore tuna casting rod curve handles 22 kgf load progressively with loadScaleKgf = 13.5', () => {
  const lightRod = computeRodCurve({ pullKgf: 18.0, loadScaleKgf: 2.85 });
  const tunaRod = computeRodCurve({ pullKgf: 18.0, loadScaleKgf: 13.5 });
  assert.ok(tunaRod.tipAngleDeg > 18 && tunaRod.tipAngleDeg < 75, `Expected realistic offshore bend, got ${tunaRod.tipAngleDeg}`);
  assert.ok(tunaRod.tipAngleDeg < lightRod.tipAngleDeg, 'XH tuna rod should flex less than finesse ML rod under identical 18 kgf pull');
});
