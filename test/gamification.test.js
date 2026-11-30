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

test('computeTensionState emits semantic code for every tension branch', () => {
  assert.equal(
    computeTensionState({ species: 'squid', pullKgf: 0, dragLimitKgf: 1.5, slipSpeedMs: 0 }).code,
    'ready'
  );
  assert.equal(
    computeTensionState({ species: 'bass', pullKgf: 0, dragLimitKgf: 3.0, slipSpeedMs: 0 }).code,
    'ready'
  );
  assert.equal(
    computeTensionState({ species: 'bass', pullKgf: 2.0, dragLimitKgf: 1.5, slipSpeedMs: 0.5, lineLeftM: 0.02 }).code,
    'empty'
  );
  assert.equal(
    computeTensionState({ species: 'bass', pullKgf: 2.0, dragLimitKgf: 1.5, slipSpeedMs: 0.5, lineLeftM: 4.5 }).code,
    'low-spool'
  );
  assert.equal(
    computeTensionState({ species: 'bigsquid', pullKgf: 3.8, dragLimitKgf: 5.0, slipSpeedMs: 0, lineLeftM: 120 }).code,
    'tear-risk'
  );
  assert.equal(
    computeTensionState({ species: 'squid', pullKgf: 1.5, dragLimitKgf: 1.0, slipSpeedMs: 0.9, lineLeftM: 120 }).code,
    'atd-slip'
  );
  assert.equal(
    computeTensionState({ species: 'bigsquid', pullKgf: 2.6, dragLimitKgf: 4.0, slipSpeedMs: 0, lineLeftM: 120 }).code,
    'high-tension'
  );
  assert.equal(
    computeTensionState({ species: 'squid', pullKgf: 0.9, dragLimitKgf: 2.0, slipSpeedMs: 0, lineLeftM: 120 }).code,
    'steady-hold'
  );
  assert.equal(
    computeTensionState({ species: 'bass', pullKgf: 4.0, dragLimitKgf: 2.5, slipSpeedMs: 1.2, lineLeftM: 120 }).code,
    'drag-screaming'
  );
  assert.equal(
    computeTensionState({ species: 'bass', pullKgf: 7.2, dragLimitKgf: 8.5, slipSpeedMs: 0, lineLeftM: 120 }).code,
    'heavy-load'
  );
  assert.equal(
    computeTensionState({ species: 'bass', pullKgf: 3.6, dragLimitKgf: 4.0, slipSpeedMs: 0, lineLeftM: 120 }).code,
    'near-slip'
  );
  assert.equal(
    computeTensionState({ species: 'bass', pullKgf: 1.5, dragLimitKgf: 4.0, slipSpeedMs: 0, lineLeftM: 120 }).code,
    'holding-firm'
  );
});

test('evaluateFightVerdict handles boatside landing (fishDistM <= 0.6) and attaches params', () => {
  const boatsideSquid = evaluateFightVerdict({
    species: 'bigsquid',
    peakPull: 2.4,
    dragSetting: 1.4,
    netOut: -14.6,
    grossOut: 1.2,
    status: 'Holding',
    fishDistM: 0.4,
  });
  assert.equal(boatsideSquid.code, 'landed-close');
  assert.equal(boatsideSquid.title, 'Landed at boatside!');
  assert.equal(boatsideSquid.tone, 'win');
  assert.equal(boatsideSquid.badgeId, 'squid-tamer');
  assert.deepEqual(boatsideSquid.params, {
    species: 'bigsquid',
    peak: 2.4,
    setting: 1.4,
    gross: 1.2,
    net: -14.6,
    fishDist: 0.4,
  });

  const boatsideBass = evaluateFightVerdict({
    species: 'bass',
    peakPull: 4.8,
    dragSetting: 3.0,
    netOut: -14.4,
    grossOut: 0,
    status: 'Holding',
    fishDistM: 0.6,
  });
  assert.equal(boatsideBass.code, 'landed-close');
  assert.equal(boatsideBass.title, 'Landed at boatside!');
  assert.equal(boatsideBass.tone, 'win');
  assert.equal(boatsideBass.badgeId, 'trophy-bass');
  assert.equal(boatsideBass.params.fishDist, 0.6);

  // Farther than 0.6 m does not trigger landed-close, but still records fishDist in params
  const midFight = evaluateFightVerdict({
    species: 'squid',
    peakPull: 1.6,
    dragSetting: 1.0,
    netOut: 0.5,
    grossOut: 0.9,
    status: 'Holding',
    fishDistM: 6.5,
  });
  assert.equal(midFight.code, 'landed');
  assert.deepEqual(midFight.params, {
    species: 'squid',
    peak: 1.6,
    setting: 1.0,
    gross: 0.9,
    net: 0.5,
    fishDist: 6.5,
  });

  // Omitting fishDistM keeps params.fishDist as null
  const locked = evaluateFightVerdict({
    species: 'bass',
    peakPull: 2.0,
    dragSetting: 4.0,
    netOut: 0,
    grossOut: 0,
    status: 'Holding',
  });
  assert.equal(locked.code, 'locked');
  assert.deepEqual(locked.params, {
    species: 'bass',
    peak: 2.0,
    setting: 4.0,
    gross: 0,
    net: 0,
    fishDist: null,
  });

  // Spooled still wins precedence over fishDistM
  const spooled = evaluateFightVerdict({
    species: 'bass',
    peakPull: 5.2,
    dragSetting: 0.5,
    netOut: 30,
    grossOut: 30,
    status: 'Line exhausted',
    fishDistM: 45,
  });
  assert.equal(spooled.code, 'spooled');
  assert.deepEqual(spooled.params, {
    species: 'bass',
    peak: 5.2,
    setting: 0.5,
    gross: 30,
    net: 30,
    fishDist: 45,
  });
});
