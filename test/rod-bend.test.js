import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  GUIDE_U,
  ROD_LENGTH_CM,
  ROD_ORIGIN_X,
  ROD_ORIGIN_Y,
  ROD_PITCH_DEFAULT_DEG,
  ROD_PITCH_MAX_DEG,
  ROD_PITCH_MIN_DEG,
  classifyRodPitch,
  computePumpStep,
  computeRodCurve,
  effectiveRodLoadKgf,
  sampleRodCurve,
  stepRodDynamics,
  stepRodPitch,
} from '../src/physics/rod-bend.js';

function polylineLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    total += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }
  return total;
}

test('exported rod geometry constants match Daiwa 24 Emeraldas AIR 83ML spec', () => {
  assert.equal(ROD_LENGTH_CM, 74);
  assert.equal(ROD_ORIGIN_X, 8.0);
  assert.equal(ROD_ORIGIN_Y, 8.95);
  assert.equal(GUIDE_U.length, 9);
  assert.equal(GUIDE_U[0], 0.22);
  assert.equal(GUIDE_U[GUIDE_U.length - 1], 1.0);
  for (let i = 1; i < GUIDE_U.length; i++) {
    assert(GUIDE_U[i] > GUIDE_U[i - 1], 'guide u positions must be strictly increasing');
  }
});

test('arc length is strictly conserved (< 0.5% error) across 0, 1.2, 2.6, 5.0, and 10.0 kgf', () => {
  const loads = [0, 1.2, 2.6, 5.0, 10.0];
  const laterals = [0, -0.75, 0.85];

  for (const pullKgf of loads) {
    for (const lateralPull of laterals) {
      const curve = computeRodCurve({ pullKgf, lateralPull });
      const arcLen = polylineLength(curve.points);
      const relErr = Math.abs(arcLen - ROD_LENGTH_CM) / ROD_LENGTH_CM;
      assert(
        relErr < 0.005,
        `expected < 0.5% arc-length error at ${pullKgf} kgf / lat ${lateralPull}, got ${(relErr * 100).toFixed(4)}%`
      );
      assert.equal(curve.points[0].x, ROD_ORIGIN_X);
      assert.equal(curve.points[0].y, ROD_ORIGIN_Y);
      assert.equal(curve.points[0].z, 0);
    }
  }
});

test('tipAngleDeg and tipDropCm increase monotonically with realistic ML eging bounds', () => {
  const loads = [0, 0.5, 1.2, 2.6, 5.0, 10.0];
  const curves = loads.map((pullKgf) => computeRodCurve({ pullKgf }));

  for (let i = 1; i < curves.length; i++) {
    assert(
      curves[i].tipAngleDeg > curves[i - 1].tipAngleDeg,
      `tipAngleDeg must increase from ${loads[i - 1]} to ${loads[i]} kgf`
    );
    assert(
      curves[i].tipDropCm > curves[i - 1].tipDropCm,
      `tipDropCm must increase from ${loads[i - 1]} to ${loads[i]} kgf`
    );
  }

  // 0 kgf: gentle natural resting droop (~2-3 deg)
  assert(curves[0].tipAngleDeg >= 1.5 && curves[0].tipAngleDeg <= 4.0);
  // 1.2 kgf (Squid): ~24-34 deg fast tip bend
  assert(curves[2].tipAngleDeg >= 24 && curves[2].tipAngleDeg <= 34);
  // 2.6 kgf (Big Squid): ~52-62 deg progressive mid-blank arc
  assert(curves[3].tipAngleDeg >= 52 && curves[3].tipAngleDeg <= 62);
  // 5.0 kgf (Sea Bass): ~75-88 deg deep parabolic bend
  assert(curves[4].tipAngleDeg >= 75 && curves[4].tipAngleDeg <= 88);
  // 10.0 kgf: bounded < 115 deg and saturates cleanly even under extreme overload
  assert(curves[5].tipAngleDeg > curves[4].tipAngleDeg && curves[5].tipAngleDeg < 115);

  const extreme = computeRodCurve({ pullKgf: 50 });
  assert(extreme.tipAngleDeg < 125 && Number.isFinite(extreme.tipDropCm));
});

test('lateralPull deflects the rod tip cleanly in matching +Z / -Z directions', () => {
  const neutral = computeRodCurve({ pullKgf: 2.2, lateralPull: 0 });
  const pos = computeRodCurve({ pullKgf: 2.2, lateralPull: 0.75 });
  const neg = computeRodCurve({ pullKgf: 2.2, lateralPull: -0.75 });

  const tip0 = neutral.points[neutral.points.length - 1];
  const tipPos = pos.points[pos.points.length - 1];
  const tipNeg = neg.points[neg.points.length - 1];

  assert.equal(tip0.z, 0);
  assert(tipPos.z > 1.0, `expected positive lateral Z deflection, got ${tipPos.z}`);
  assert(tipNeg.z < -1.0, `expected negative lateral Z deflection, got ${tipNeg.z}`);
  assert(Math.abs(tipPos.z + tipNeg.z) < 1e-9, 'opposite lateralPull values should be symmetric');

  // Lateral deflection also works at light / zero pull and heavy loads (> 90 deg)
  const heavyPos = computeRodCurve({ pullKgf: 10.0, lateralPull: 0.6 });
  const heavyNeg = computeRodCurve({ pullKgf: 10.0, lateralPull: -0.6 });
  assert(heavyPos.points[heavyPos.points.length - 1].z > 0.5);
  assert(heavyNeg.points[heavyNeg.points.length - 1].z < -0.5);
});

test('sampleRodCurve returns accurate orthonormal (tangent, downward normal) frames', () => {
  const curve = computeRodCurve({ pullKgf: 3.2, lateralPull: 0.4 });
  const start = sampleRodCurve(curve, 0);
  const mid = sampleRodCurve(curve, 0.48);
  const end = sampleRodCurve(curve, 1);

  assert(Math.abs(start.x - ROD_ORIGIN_X) < 1e-12);
  assert(Math.abs(start.y - ROD_ORIGIN_Y) < 1e-12);
  assert(Math.abs(start.tx - 1) < 1e-12 && Math.abs(start.ny + 1) < 1e-12);

  const lastPt = curve.points[curve.points.length - 1];
  assert(Math.abs(end.x - lastPt.x) < 1e-12);
  assert(Math.abs(end.y - lastPt.y) < 1e-12);
  assert(Math.abs(end.z - lastPt.z) < 1e-12);

  for (const u of [0, 0.13, 0.48, 0.77, 1.0]) {
    const s = sampleRodCurve(curve, u);
    const tMag = Math.hypot(s.tx, s.ty, s.tz);
    const nMag = Math.hypot(s.nx, s.ny, s.nz);
    const dot = s.tx * s.nx + s.ty * s.ny + s.tz * s.nz;
    assert(Math.abs(tMag - 1) < 1e-9, `tangent not unit length at u=${u}`);
    assert(Math.abs(nMag - 1) < 1e-9, `normal not unit length at u=${u}`);
    assert(Math.abs(dot) < 1e-9, `tangent and normal not orthogonal at u=${u}`);
  }

  // Clamping out-of-range u values
  assert.deepEqual(sampleRodCurve(curve, -0.5), start);
  assert.deepEqual(sampleRodCurve(curve, 1.5), end);
  assert.ok(Number.isFinite(mid.x));
});

test('stepRodDynamics converges smoothly toward target pull without NaN or instability', () => {
  let state = { load: 0, vel: 0 };
  const target = 2.6;
  let peakLoad = 0;

  for (let i = 0; i < 120; i++) {
    state = stepRodDynamics(state, target, 1 / 60);
    assert(Number.isFinite(state.load) && Number.isFinite(state.vel));
    if (state.load > peakLoad) peakLoad = state.load;
  }

  // Subtle underdamped carbon recovery rebound above target, settling smoothly within 0.01 kgf
  assert(peakLoad > target && peakLoad < target * 1.25, `unexpected peak rebound ${peakLoad}`);
  assert(Math.abs(state.load - target) < 0.01, `expected convergence to ${target}, got ${state.load}`);
  assert(Math.abs(state.vel) < 0.05, `expected near-zero resting velocity, got ${state.vel}`);

  // Large dt (e.g. tab resume or pause) must stay completely stable and finite
  const hugeStep = stepRodDynamics({ load: 0, vel: 12 }, 4.5, 25.0);
  assert(Number.isFinite(hugeStep.load) && Number.isFinite(hugeStep.vel));
  assert(Math.abs(hugeStep.load - 4.5) < 1e-6);
  assert(Math.abs(hugeStep.vel) < 1e-6);

  // Zero / negative dt preserves state; NaN / negative pull clamps safely
  assert.deepEqual(stepRodDynamics({ load: 1.5, vel: 0.4 }, 3.0, 0), { load: 1.5, vel: 0.4 });
  const safeNeg = stepRodDynamics({ load: 1.0, vel: 0 }, -5.0, 1.0);
  assert(Number.isFinite(safeNeg.load) && Math.abs(safeNeg.load) < 0.02);
  const safeNan = stepRodDynamics(null, Number.NaN, Number.NaN);
  assert.deepEqual(safeNan, { load: 0, vel: 0 });
});

test('effectiveRodLoadKgf scales blank load realistically from 0 deg low stance to 60 deg fighting arc', () => {
  const low = effectiveRodLoadKgf(3.0, 0);
  const mid = effectiveRodLoadKgf(3.0, 35);
  const high = effectiveRodLoadKgf(3.0, 60);
  assert(low > 0.8 && low < mid, `expected low stance (${low}) < mid (${mid})`);
  assert(mid < high && high <= 3.6, `expected mid (${mid}) < high (${high})`);
  assert.equal(effectiveRodLoadKgf(0, 55), 0);

  assert.equal(classifyRodPitch(5), 'low');
  assert.equal(classifyRodPitch(20), 'mid');
  assert.equal(classifyRodPitch(50), 'sweet');
  assert.equal(classifyRodPitch(70), 'warn');
  assert.equal(classifyRodPitch(80), 'high-stick');
});

test('stepRodPitch converges critically damped without overshoot and clamps cleanly to [0, 85]', () => {
  let st = { deg: 15, vel: 0 };
  for (let i = 0; i < 60; i++) {
    st = stepRodPitch(st, 60, 1 / 60);
    assert(st.deg >= ROD_PITCH_MIN_DEG && st.deg <= 60.001, `unexpected overshoot: ${st.deg}`);
  }
  assert(Math.abs(st.deg - 60) < 0.05);

  const clampedHi = stepRodPitch({ deg: ROD_PITCH_DEFAULT_DEG, vel: 0 }, 140, 3.0);
  assert.equal(clampedHi.deg, ROD_PITCH_MAX_DEG);
  const clampedLo = stepRodPitch({ deg: ROD_PITCH_DEFAULT_DEG, vel: 0 }, -20, 3.0);
  assert.equal(clampedLo.deg, ROD_PITCH_MIN_DEG);
});

test('computePumpStep rewards Lift -> Drop & Reel rhythm with lift gain and retrieve speed boost', () => {
  // Lifting during rest pulls the fish closer and adds tactile rod bend load
  const lift = computePumpStep({
    pitchDeg: 42,
    pitchVelDegS: 50,
    reeling: false,
    running: false,
    fishDistM: 12,
    dt: 0.1,
  });
  assert(lift.liftGainM > 0.05 && lift.liftGainM < 0.5, `unexpected liftGainM: ${lift.liftGainM}`);
  assert(lift.pumpLoadKgf > 0.3);
  assert.equal(lift.retrieveMultiplier, 1.0);

  // Lowering while holding Reel boosts retrieve speed smoothly
  const dropReel = computePumpStep({
    pitchDeg: 32,
    pitchVelDegS: -55,
    reeling: true,
    running: false,
    fishDistM: 12,
    dt: 0.1,
  });
  assert.equal(dropReel.liftGainM, 0);
  assert(dropReel.retrieveMultiplier > 1.4 && dropReel.retrieveMultiplier <= 1.65);

  // During a fish surge, lifting does not cheat-pull the fish in
  const surgeLift = computePumpStep({
    pitchDeg: 45,
    pitchVelDegS: 50,
    reeling: false,
    running: true,
    fishDistM: 12,
    dt: 0.1,
  });
  assert.equal(surgeLift.liftGainM, 0);
});
