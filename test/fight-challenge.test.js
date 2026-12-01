import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LANDED_DIST_M,
  SPECIES_LIMITS,
  beginFightSurge,
  createFightChallenge,
  enterFightRest,
  resetFightChallenge,
  stepFightChallenge,
} from '../src/physics/fight-challenge.js';
import { stepFightDistance } from '../src/physics/kinematics.js';

test('drag set too tight against a surging Big Squid tears tentacles and triggers escape', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 10);

  let escaped = false;
  for (let i = 0; i < 40; i++) {
    const res = stepFightChallenge(ch, {
      species: 'bigsquid',
      pullKgf: 2.5,
      dragLimitKgf: 4.5, // way above safeDragMaxKgf (2.35 kgf), spool locked
      slipSpeedMs: 0,
      fishDistM: 10,
      lineLeftM: 150,
      reeling: false,
      running: true,
    }, 0.05);
    if (res.justEscaped) {
      escaped = true;
      break;
    }
  }

  assert.equal(escaped, true);
  assert.equal(ch.outcome, 'escaped');
  assert.equal(ch.phase, 'escaped');
  assert.equal(ch.failReason, 'drag-too-strong');
  assert.equal(ch.stress, 100);
});

test('drag set too tight on Sea Bass overloads PE 0.8 leader and snaps off', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 12);

  let escaped = false;
  for (let i = 0; i < 40; i++) {
    const res = stepFightChallenge(ch, {
      species: 'bass',
      pullKgf: 4.8,
      dragLimitKgf: 7.5, // locked above 4.5 kgf ML + PE 0.8 threshold
      slipSpeedMs: 0,
      fishDistM: 12,
      lineLeftM: 150,
      reeling: false,
      running: true,
    }, 0.05);
    if (res.justEscaped) {
      escaped = true;
      break;
    }
  }

  assert.equal(escaped, true);
  assert.equal(ch.outcome, 'escaped');
  assert.equal(ch.failReason, 'drag-too-strong');
});

test('reeling while the fish is actively pushing causes rapid hook-pull escape', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 10);

  let sawWarning = false;
  let escaped = false;
  for (let i = 0; i < 40; i++) {
    const res = stepFightChallenge(ch, {
      species: 'bass',
      pullKgf: 3.6,
      dragLimitKgf: 1.8, // safe drag setting — ONLY mistake is reeling during surge!
      slipSpeedMs: 1.4,
      fishDistM: 11.5,
      lineLeftM: 148,
      reeling: true,
      running: true,
    }, 0.05);
    if (ch.warningCode === 'stop-reeling') sawWarning = true;
    if (res.justEscaped) {
      escaped = true;
      break;
    }
  }

  assert.equal(sawWarning, true);
  assert.equal(escaped, true);
  assert.equal(ch.outcome, 'escaped');
  assert.equal(ch.failReason, 'reeled-against-push');
});

test('releasing reel during surge recovers stress and allows winning when reeled to the rod in rest', () => {
  const ch = createFightChallenge();
  let dist = 8.0;
  beginFightSurge(ch, dist);

  // Brief mistake: reel for 0.35 s during surge -> stress climbs, but does not break
  for (let i = 0; i < 7; i++) {
    stepFightChallenge(ch, {
      species: 'bigsquid',
      pullKgf: 2.2,
      dragLimitKgf: 1.2,
      slipSpeedMs: 0.9,
      fishDistM: dist,
      lineLeftM: 150,
      reeling: true,
      running: true,
    }, 0.05);
  }
  assert(ch.stress > 25 && ch.stress < 95, `Expected recoverable stress, got ${ch.stress}`);
  assert.equal(ch.outcome, null);

  // Player releases reel and lets ATD drag cushion the rest of the surge -> stress drops cleanly
  for (let i = 0; i < 30; i++) {
    dist = stepFightDistance(dist, 0.05, 0);
    stepFightChallenge(ch, {
      species: 'bigsquid',
      pullKgf: 2.2,
      dragLimitKgf: 1.2,
      slipSpeedMs: 1.0,
      fishDistM: dist,
      lineLeftM: 148,
      reeling: false,
      running: true,
    }, 0.05);
  }
  assert(ch.stress < 20, `Expected stress recovery under smooth ATD slip, got ${ch.stress}`);
  assert.equal(ch.outcome, null);

  // Surge ends -> enter calm rest window -> reel fish all the way to rod (<= 0.5 m) to WIN!
  enterFightRest(ch);
  assert.equal(ch.phase, 'rest');
  assert.equal(ch.warningCode, 'reel-now');

  let won = false;
  for (let i = 0; i < 120; i++) {
    dist = stepFightDistance(dist, 0, 0.12);
    const res = stepFightChallenge(ch, {
      species: 'bigsquid',
      pullKgf: 0.75,
      dragLimitKgf: 1.2,
      slipSpeedMs: 0,
      fishDistM: dist,
      lineLeftM: 150,
      reeling: true,
      running: false,
    }, 0.05);
    if (res.justWon) {
      won = true;
      break;
    }
  }

  assert.equal(won, true);
  assert.equal(ch.outcome, 'won');
  assert.equal(ch.phase, 'won');
  assert(dist <= LANDED_DIST_M);
});

test('rest window transitions through amber telegraph into automatic counter-surge if not yet landed', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 15);
  enterFightRest(ch);

  const limits = SPECIES_LIMITS.squid;
  let sawTelegraph = false;
  let triggeredSurge = false;
  const totalSteps = Math.ceil((limits.restDurationS + limits.telegraphDurationS + 0.5) / 0.1);

  for (let i = 0; i < totalSteps; i++) {
    const res = stepFightChallenge(ch, {
      species: 'squid',
      pullKgf: 0.08,
      dragLimitKgf: 0.8,
      slipSpeedMs: 0,
      fishDistM: 9.0,
      lineLeftM: 150,
      reeling: false,
      running: false,
    }, 0.1);
    if (ch.phase === 'telegraph') sawTelegraph = true;
    if (res.triggerNextSurge) {
      triggeredSurge = true;
      break;
    }
  }

  assert.equal(sawTelegraph, true);
  assert.equal(triggeredSurge, true);
  assert.equal(ch.phase, 'surge');
  assert.equal(ch.surgeCount, 2);
});

test('emptying the spool immediately causes a spooled escape and reset clears state', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 10);

  const res = stepFightChallenge(ch, {
    species: 'bass',
    pullKgf: 4.0,
    dragLimitKgf: 1.0,
    slipSpeedMs: 2.0,
    fishDistM: 40,
    lineLeftM: 0.02,
    reeling: false,
    running: true,
  }, 0.05);

  assert.equal(res.justEscaped, true);
  assert.equal(ch.outcome, 'escaped');
  assert.equal(ch.failReason, 'spooled');

  // Escape elapsed increments while escaped (for 3D slow-mo escape animation)
  stepFightChallenge(ch, { species: 'bass' }, 0.25);
  assert(Math.abs(ch.escapeElapsed - 0.25) < 1e-12);

  // Reset restores clean idle state
  resetFightChallenge(ch, 10);
  assert.equal(ch.phase, 'idle');
  assert.equal(ch.outcome, null);
  assert.equal(ch.stress, 0);
  assert.equal(ch.escapeElapsed, 0);
  assert.equal(ch.pumpCount, 0);
});

test('high-sticking past 75 deg under load warns and causes high-stick escape', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 12);

  let sawWarn = false;
  let escaped = false;
  for (let i = 0; i < 40; i++) {
    const res = stepFightChallenge(ch, {
      species: 'bass',
      pullKgf: 3.0,
      dragLimitKgf: 2.0, // safe drag, not reeling — ONLY mistake is high-sticking at 82 deg!
      slipSpeedMs: 0.8,
      fishDistM: 12,
      lineLeftM: 150,
      reeling: false,
      running: true,
      rodPitchDeg: 82,
      rodPitchVelDegS: 0,
    }, 0.05);
    if (ch.warningCode === 'high-stick') sawWarn = true;
    if (res.justEscaped) {
      escaped = true;
      break;
    }
  }

  assert.equal(sawWarn, true);
  assert.equal(escaped, true);
  assert.equal(ch.failReason, 'high-stick');
});

test('pointing rod too low (< 12 deg) during a surge removes cushion and causes rod-too-low escape', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 10);

  let sawWarn = false;
  let escaped = false;
  for (let i = 0; i < 50; i++) {
    const res = stepFightChallenge(ch, {
      species: 'bigsquid',
      pullKgf: 2.1,
      dragLimitKgf: 1.5, // safe drag, not reeling — ONLY mistake is rod pointed straight at 4 deg!
      slipSpeedMs: 0.9,
      fishDistM: 10,
      lineLeftM: 150,
      reeling: false,
      running: true,
      rodPitchDeg: 4,
      rodPitchVelDegS: 0,
    }, 0.05);
    if (ch.warningCode === 'raise-rod') sawWarn = true;
    if (res.justEscaped) {
      escaped = true;
      break;
    }
  }

  assert.equal(sawWarn, true);
  assert.equal(escaped, true);
  assert.equal(ch.failReason, 'rod-too-low');
});

test('dropping rod rapidly without reeling warns slack-line, while clean Lift -> Drop & Reel tracks pumps', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 10);
  enterFightRest(ch);

  // Fast drop without reeling builds slack stress & warning
  stepFightChallenge(ch, {
    species: 'bass',
    pullKgf: 0.08,
    dragLimitKgf: 2.2,
    slipSpeedMs: 0,
    fishDistM: 10,
    lineLeftM: 150,
    reeling: false,
    running: false,
    rodPitchDeg: 25,
    rodPitchVelDegS: -45,
  }, 0.15);
  assert.equal(ch.warningCode, 'slack-line');
  assert(ch.stress > 4);

  // Clean pump cycle: lift to 54 deg, then lower to 18 deg while reeling -> pumpCount increments and stress recovers!
  stepFightChallenge(ch, {
    species: 'bass',
    pullKgf: 0.4,
    dragLimitKgf: 2.2,
    slipSpeedMs: 0,
    fishDistM: 9.5,
    lineLeftM: 150,
    reeling: false,
    running: false,
    rodPitchDeg: 54,
    rodPitchVelDegS: 30,
  }, 0.1);
  assert.equal(ch.pumpState, 'lifted');

  const pumpRes = stepFightChallenge(ch, {
    species: 'bass',
    pullKgf: 1.15,
    dragLimitKgf: 2.2,
    slipSpeedMs: 0,
    fishDistM: 8.8,
    lineLeftM: 150,
    reeling: true,
    running: false,
    rodPitchDeg: 18,
    rodPitchVelDegS: -40,
  }, 0.1);
  assert.equal(pumpRes.justCompletedPump, true);
  assert.equal(ch.pumpCount, 1);
  assert.equal(ch.pumpState, 'ready');
});

test('surge reaction grace softens initial 220 ms reel overlap and emits justEnteredTelegraph signal', () => {
  const ch = createFightChallenge();
  beginFightSurge(ch, 10);

  // Brief reaction overlap during first 0.10 s of a surge stays gentler than sustained reeling
  stepFightChallenge(ch, {
    species: 'bass',
    pullKgf: 3.2,
    dragLimitKgf: 2.0,
    slipSpeedMs: 1.0,
    fishDistM: 10,
    lineLeftM: 150,
    reeling: true,
    running: true,
    rodPitchDeg: 45,
  }, 0.10);
  const graceStress = ch.stress;
  assert(graceStress > 0 && graceStress < 10, `expected gentle grace stress, got ${graceStress}`);

  // Past 0.22 s reaction window, continued reeling against surge builds full stress rapidly
  stepFightChallenge(ch, {
    species: 'bass',
    pullKgf: 3.2,
    dragLimitKgf: 2.0,
    slipSpeedMs: 1.0,
    fishDistM: 10,
    lineLeftM: 150,
    reeling: true,
    running: true,
    rodPitchDeg: 45,
  }, 0.15);
  const beforeFull = ch.stress;
  stepFightChallenge(ch, {
    species: 'bass',
    pullKgf: 3.2,
    dragLimitKgf: 2.0,
    slipSpeedMs: 1.0,
    fishDistM: 10,
    lineLeftM: 150,
    reeling: true,
    running: true,
    rodPitchDeg: 45,
  }, 0.10);
  assert((ch.stress - beforeFull) > graceStress * 2.0, 'expected full reel danger after grace window');
});
