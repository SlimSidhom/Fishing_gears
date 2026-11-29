import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BADGES,
  computeTensionState,
  createPlayground,
  evaluateFightVerdict,
} from '../src/ui/gamification.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

test('computeTensionState flags squid tentacle tear risk when locked at high pull', () => {
  const danger = computeTensionState({
    species: 'bigsquid',
    pullKgf: 3.8,
    dragLimitKgf: 5.0,
    slipSpeedMs: 0,
    lineLeftM: 120,
  });
  assert.equal(danger.level, 'danger');
  assert.match(danger.label, /tear risk/i);

  const optimal = computeTensionState({
    species: 'squid',
    pullKgf: 1.5,
    dragLimitKgf: 1.0,
    slipSpeedMs: 0.9,
    lineLeftM: 120,
  });
  assert.equal(optimal.level, 'optimal');

  const lowSpool = computeTensionState({
    species: 'bass',
    pullKgf: 2.0,
    dragLimitKgf: 1.5,
    slipSpeedMs: 0.8,
    lineLeftM: 4,
  });
  assert.equal(lowSpool.level, 'danger');
  assert.match(lowSpool.label, /low spool/i);
});

test('evaluateFightVerdict scores landed, tear-risk, and spooled runs accurately', () => {
  const spooled = evaluateFightVerdict({
    species: 'bass',
    peakPull: 5.0,
    dragSetting: 0.4,
    netOut: 30,
    grossOut: 30,
    status: 'Line exhausted',
  });
  assert.equal(spooled.code, 'spooled');
  assert.equal(spooled.tone, 'lose');
  assert.equal(spooled.badgeId, null);

  const tearRisk = evaluateFightVerdict({
    species: 'bigsquid',
    peakPull: 2.6,
    dragSetting: 5.0,
    netOut: 0,
    grossOut: 0,
    status: 'Holding',
  });
  assert.equal(tearRisk.code, 'tear-risk');
  assert.equal(tearRisk.tone, 'warn');

  const cleanSquid = evaluateFightVerdict({
    species: 'squid',
    peakPull: 1.3,
    dragSetting: 1.0,
    netOut: 0.8,
    grossOut: 0.8,
    status: 'Holding',
  });
  assert.equal(cleanSquid.code, 'landed');
  assert.equal(cleanSquid.tone, 'win');
  assert.equal(cleanSquid.badgeId, 'squid-tamer');

  const cleanBass = evaluateFightVerdict({
    species: 'bass',
    peakPull: 5.0,
    dragSetting: 2.5,
    netOut: 2.4,
    grossOut: 2.4,
    status: 'Holding',
  });
  assert.equal(cleanBass.code, 'landed');
  assert.equal(cleanBass.badgeId, 'trophy-bass');
});

test('createPlayground persists discovered parts, unique badges, and catches', () => {
  const store = memoryStorage();
  const pg = createPlayground({ totalParts: 53, storage: store });

  assert.equal(pg.discoverPart('spool').isNew, true);
  assert.equal(pg.discoverPart('spool').isNew, false);
  assert.equal(pg.discoverPart('dragKnob').count, 2);

  const firstUnlock = pg.unlock('first-cast');
  assert.equal(firstUnlock.id, 'first-cast');
  assert.equal(pg.unlock('first-cast'), null);

  const catchRes = pg.recordCatch({ tone: 'win', badgeId: 'squid-tamer' });
  assert.equal(catchRes.catches, 1);
  assert.equal(catchRes.badge.id, 'squid-tamer');

  // Rehydrate from storage
  const pg2 = createPlayground({ totalParts: 53, storage: store });
  const snap = pg2.getState();
  assert.equal(snap.discoveredCount, 2);
  assert.equal(snap.unlockedCount, 2);
  assert.equal(snap.catches, 1);
  assert.equal(snap.totalBadges, BADGES.length);

  pg2.reset();
  assert.equal(pg2.getState().discoveredCount, 0);
  assert.equal(pg2.getState().unlockedCount, 0);
  assert.equal(pg2.getState().catches, 0);
});
