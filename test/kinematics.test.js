import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FIGHT_BOATSIDE_M,
  FIGHT_BOATSIDE_X,
  FIGHT_UNITS_PER_M,
  castReleaseStep,
  clearWrapState,
  createWrapState,
  fightDistanceToX,
  packRadius,
  pickupPerTurnCm,
  recordWraps,
  sectionOf,
  shouldTripBail,
  stepFightDistance,
  stepLineInventory,
} from '../src/physics/kinematics.js';

const GEAR_RATIO = 5.7;
const R0 = 1.8;
const R_FULL = 80 / (2 * Math.PI * GEAR_RATIO);
const CAP = 200;

test('packRadius interpolates spool cross-sectional area and clamps to bounds', () => {
  assert.equal(packRadius(0, CAP, R0, R_FULL), R0);
  assert(Math.abs(packRadius(CAP, CAP, R0, R_FULL) - R_FULL) < 1e-12);
  assert.equal(packRadius(-10, CAP, R0, R_FULL), R0);
  assert(Math.abs(packRadius(CAP + 50, CAP, R0, R_FULL) - R_FULL) < 1e-12);

  const half = packRadius(CAP / 2, CAP, R0, R_FULL);
  assert(half > R0 && half < R_FULL);
  assert(Math.abs(pickupPerTurnCm(GEAR_RATIO, R_FULL) - 80) < 1e-9);
});

test('sectionOf wraps cleanly across colour boundaries and negative metres', () => {
  assert.equal(sectionOf(0, 5, 5), 0);
  assert.equal(sectionOf(4.99, 5, 5), 0);
  assert.equal(sectionOf(5, 5, 5), 1);
  assert.equal(sectionOf(25, 5, 5), 0);
  assert.equal(sectionOf(-0.1, 5, 5), 4);
});

test('shouldTripBail triggers only when open bail crosses a full rotor revolution', () => {
  const rev = Math.PI * 2;
  assert.equal(shouldTripBail(rev * 0.8, rev * 0.9, true), false);
  assert.equal(shouldTripBail(rev * 0.9, rev * 1.1, true), true);
  assert.equal(shouldTripBail(rev * 0.9, rev * 1.1, false), false);
});

test('castReleaseStep releases the full cast length smoothly over its duration', () => {
  let elapsed = 0;
  let total = 0;
  let done = false;
  for (let i = 0; i < 40; i++) {
    const res = castReleaseStep(elapsed, 0.05, 2, 5);
    elapsed = res.nextElapsed;
    total += res.payoutM;
    done = res.done;
  }
  assert.equal(done, true);
  assert(Math.abs(total - 5) < 1e-12);
});

test('stepLineInventory clamps spool empty/full limits and computes net gain', () => {
  const normal = stepLineInventory(150, CAP, 0.8, 0);
  assert.equal(normal.nextM, 150.8);
  assert.equal(normal.retrieved, 0.8);
  assert.equal(normal.paid, 0);
  assert(Math.abs(normal.gain - 0.8) < 1e-12);

  const capped = stepLineInventory(199.5, CAP, 1.2, 0);
  assert.equal(capped.nextM, 200);
  assert(Math.abs(capped.retrieved - 0.5) < 1e-12);

  const emptied = stepLineInventory(0.3, CAP, 0, 1.0);
  assert.equal(emptied.nextM, 0);
  assert(Math.abs(emptied.paid - 0.3) < 1e-12);

  const simultaneous = stepLineInventory(100, CAP, 0.4, 1.0);
  assert(Math.abs(simultaneous.nextM - 99.4) < 1e-12);
  assert(Math.abs(simultaneous.gain + 0.6) < 1e-12);
});

test('recordWraps samples colour and angle grids, rolls back on payout, and trims old wraps', () => {
  const opts = { rx: 3.85, sectionLength: 5, wrapMetres: 6, wrapStep: Math.PI / 16 };
  const st = createWrapState();

  // Wind across a 5 m colour boundary (149.5 -> 150.5)
  recordWraps(st, 149.5, 150.5, 0, Math.PI, 0, -0.5, opts);
  assert.equal(st.wrapDirty, true);
  assert(st.wraps.some((p) => Math.abs(p.m - 150) < 1e-6));
  assert(st.wrapTip && Math.abs(st.wrapTip.m - 150.5) < 1e-9);

  // Unwind back to 149.8
  recordWraps(st, 150.5, 149.8, Math.PI, Math.PI * 0.3, -0.5, -0.15, opts);
  assert(st.wrapTip && Math.abs(st.wrapTip.m - 149.8) < 1e-9);
  assert.equal(st.wrapNeedsStart, true);

  // Wind far enough to trim wraps older than wrapMetres (6 m)
  recordWraps(st, 149.8, 160.0, Math.PI * 0.3, Math.PI * 20, -0.15, -1.0, opts);
  assert(st.wraps[0].m >= 153.5);

  clearWrapState(st);
  assert.equal(st.wraps.length, 0);
  assert.equal(st.wrapTip, null);
});

test('stepFightDistance grows on drag payout, holds when idle, and shrinks only while reeling', () => {
  const afterRun = stepFightDistance(15, 3.4, 0);
  assert(Math.abs(afterRun - 18.4) < 1e-12);

  // Idle after run: fish stays at 18.4 m (never snaps back automatically)
  assert.equal(stepFightDistance(afterRun, 0, 0), afterRun);

  // Reeling pulls fish closer; simultaneous payout + retrieve adjusts by net difference
  assert(Math.abs(stepFightDistance(afterRun, 0, 2.4) - 16.0) < 1e-12);
  assert(Math.abs(stepFightDistance(16.0, 1.5, 0.5) - 17.0) < 1e-12);

  // Clamps cleanly at 0 m boatside
  assert.equal(stepFightDistance(0.4, 0, 1.2), 0);
});

test('fightDistanceToX moves the fish linearly by the exact braid length paid out or reeled in', () => {
  assert.equal(fightDistanceToX(FIGHT_BOATSIDE_M), FIGHT_BOATSIDE_X);
  assert.equal(fightDistanceToX(0), FIGHT_BOATSIDE_X);

  // Every metre paid out or reeled in maps strictly to FIGHT_UNITS_PER_M scene units
  const x10 = fightDistanceToX(10);
  const x15 = fightDistanceToX(15);
  const x7 = fightDistanceToX(7);
  assert(Math.abs((x15 - x10) - 5 * FIGHT_UNITS_PER_M) < 1e-12);
  assert(Math.abs((x10 - x7) - 3 * FIGHT_UNITS_PER_M) < 1e-12);

  // Multi-surge + Hold-to-Reel sequence: second surge pushes strictly from where reeling stopped
  let dist = 10;
  dist = stepFightDistance(dist, 4.5, 0);    // 1st pull: +4.5 m -> 14.5 m
  assert(Math.abs(dist - 14.5) < 1e-12);
  dist = stepFightDistance(dist, 0, 8.0);    // Hold-to-Reel: -8.0 m -> 6.5 m
  assert(Math.abs(dist - 6.5) < 1e-12);
  const xAfterReel = fightDistanceToX(dist);
  dist = stepFightDistance(dist, 3.0, 0);    // 2nd pull starts from 6.5 m -> 9.5 m
  assert(Math.abs(dist - 9.5) < 1e-12);
  assert(Math.abs((fightDistanceToX(dist) - xAfterReel) - 3.0 * FIGHT_UNITS_PER_M) < 1e-12);
});
