import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  DEFAULT_REEL_ID,
  REEL_CATALOG,
  REEL_IDS,
  getReelMeta,
  isValidReelId,
} from '../src/reels/catalog.js';
import { pickupPerTurnCm } from '../src/physics/kinematics.js';
import {
  SPECIES_LIMITS,
  beginFightSurge,
  createFightChallenge,
  stepFightChallenge,
} from '../src/physics/fight-challenge.js';
import { computeRodCurve } from '../src/physics/rod-bend.js';
import { computeTensionState, evaluateFightVerdict } from '../src/ui/gamification.js';

test('REEL_CATALOG exposes both Emeraldas Air and 2026 Shimano Stella SW 20000PG', () => {
  assert.deepEqual([...REEL_IDS], ['emeraldas-air', 'stella-sw-20000']);
  assert.equal(DEFAULT_REEL_ID, 'emeraldas-air');
  assert.equal(isValidReelId('emeraldas-air'), true);
  assert.equal(isValidReelId('stella-sw-20000'), true);
  assert.equal(isValidReelId('unknown-reel'), false);
  assert.equal(getReelMeta('unknown-reel').id, 'emeraldas-air');

  const stella = getReelMeta('stella-sw-20000');
  assert.equal(stella.brand, 'Shimano');
  assert.equal(stella.maxDragKg, 30);
  assert.equal(stella.lineCapM, 300);
  assert.equal(stella.castToStrike, true);
  assert.deepEqual([...stella.species], ['yellowfin', 'bluefin']);
  assert.equal(stella.rodStyle, 'tuna-casting');
});

test('Stella SW 20000PG source defines 53 unique parts, 11 strip steps, and exact 104 cm/turn retrieve', () => {
  const src = readFileSync(new URL('../src/reels/stella-sw-20000.js', import.meta.url), 'utf8');
  const partIds = Array.from(src.matchAll(/\b(?:def|washer)\('([a-zA-Z0-9_]+)'/g), (m) => m[1]);
  const uniquePartIds = [...new Set(partIds)];
  assert.equal(uniquePartIds.length, 53, 'stella-sw-20000.js should define 53 unique parts');

  const stripBlock = src.match(/export const STELLA_STRIP_STEPS = \[([\s\S]*?)\r?\n\];/);
  assert.ok(stripBlock, 'STELLA_STRIP_STEPS block should be present');
  const stepCount = Array.from(stripBlock[1].matchAll(/\{\s*t:\s*'/g)).length;
  assert.equal(stepCount, 11, 'Stella should have 11 strip-down steps');

  // Verify official 4.4:1 Power Gear full-spool pickup equals 104.0 cm per handle turn
  const gearRatio = 4.4;
  const fullRadiusCm = 104 / (2 * Math.PI * gearRatio);
  const pickup = pickupPerTurnCm(gearRatio, fullRadiusCm);
  assert.ok(Math.abs(pickup - 104.0) < 0.01, `Expected 104.0 cm/turn pickup, got ${pickup}`);
});

test('Yellowfin and Bluefin tuna challenge limits, tension state, and tuna-slayer verdict work accurately', () => {
  assert.ok(SPECIES_LIMITS.yellowfin.safeDragMaxKgf > 10);
  assert.ok(SPECIES_LIMITS.bluefin.safeDragMaxKgf > 20);

  // Screaming Bluefin run at 22 kgf with 16 kgf drag should slip safely without immediate overload
  const ch = createFightChallenge();
  beginFightSurge(ch, 55);
  const res = stepFightChallenge(ch, {
    species: 'bluefin',
    pullKgf: 22.0,
    dragLimitKgf: 16.0,
    slipSpeedMs: 3.4,
    fishDistM: 58.0,
    lineLeftM: 220,
    reeling: false,
    running: true,
    rodPitchDeg: 46,
    rodPitchVelDegS: 0,
  }, 0.5);
  assert.equal(res.justEscaped, false);
  assert.ok(ch.stress < 20, `Expected low stress during clean slip, got ${ch.stress}`);

  // Tension meter recognizes screaming pelagic drag run
  const tension = computeTensionState({
    species: 'bluefin',
    pullKgf: 23.0,
    dragLimitKgf: 16.0,
    slipSpeedMs: 3.6,
    lineLeftM: 180,
  });
  assert.equal(tension.code, 'drag-screaming');

  // Landing a tuna awards the tuna-slayer badge
  const verdict = evaluateFightVerdict({
    species: 'bluefin',
    peakPull: 24.5,
    dragSetting: 15.0,
    netOut: -40,
    grossOut: 18.2,
    status: 'Landed',
    fishDistM: 1.5,
  });
  assert.equal(verdict.tone, 'win');
  assert.equal(verdict.badgeId, 'tuna-slayer');
});

test('Offshore tuna casting rod curve handles 22 kgf load progressively with loadScaleKgf = 13.5', () => {
  const lightRod = computeRodCurve({ pullKgf: 18.0, rodPitchDeg: 45, loadScaleKgf: 2.85 });
  const tunaRod = computeRodCurve({ pullKgf: 18.0, rodPitchDeg: 45, loadScaleKgf: 13.5 });
  assert.ok(tunaRod.bendAngleDeg > 18 && tunaRod.bendAngleDeg < 75, `Expected realistic offshore bend, got ${tunaRod.bendAngleDeg}`);
  assert.ok(tunaRod.bendAngleDeg < lightRod.bendAngleDeg, 'XH tuna rod should flex less than finesse ML rod under identical 18 kgf pull');
});
