/**
 * Pure, DOM-free gamification and fight-feedback helpers for the
 * Emeraldas Air interactive viewer. Safe to import in both browser and Node tests.
 */

export const STORAGE_KEY = 'emeraldas-air-playground-v1';

export const BADGES = Object.freeze([
  Object.freeze({
    id: 'first-cast',
    icon: '🎯',
    title: 'First Cast',
    desc: 'Release 5 m of braid over the LC-ABS lip.',
  }),
  Object.freeze({
    id: 'smooth-wind',
    icon: '⚡',
    title: 'Airdrive Flow',
    desc: 'Complete a full handle revolution.',
  }),
  Object.freeze({
    id: 'xray-scout',
    icon: '🔍',
    title: 'X-Ray Scout',
    desc: 'Inspect an internal gear or bearing.',
  }),
  Object.freeze({
    id: 'master-mechanic',
    icon: '🔧',
    title: 'Master Mechanic',
    desc: 'Reach the final assembly in Strip-down.',
  }),
  Object.freeze({
    id: 'squid-tamer',
    icon: '🦑',
    title: 'Squid Tamer',
    desc: 'Land a Squid or Big Squid with smooth ATD drag.',
  }),
  Object.freeze({
    id: 'trophy-bass',
    icon: '🐟',
    title: 'Bass Wrangler',
    desc: 'Hold strong against a surging Sea Bass.',
  }),
  Object.freeze({
    id: 'pump-master',
    icon: '🎣',
    title: 'Pump Master',
    desc: 'Land a catch using at least two clean Lift → Drop & Reel pumps.',
  }),
  Object.freeze({
    id: 'tuna-slayer',
    icon: '🏆',
    title: 'Red Tuna Slayer',
    desc: 'Cast a topwater popper and land a 40, 80, or 120 kg Red Tuna on the Stella SW 14000XG.',
  }),
]);

const BADGE_BY_ID = new Map(BADGES.map((badge) => [badge.id, badge]));

function clampPct(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function isSquidSpecies(species) {
  return species === 'squid' || species === 'bigsquid';
}

function isTunaSpecies(species) {
  return species === 'tuna40' || species === 'tuna80' || species === 'tuna120';
}

/**
 * Computes real-time tension meter state during a drag fight.
 *
 * @param {object} params
 * @param {string} params.species - 'squid' | 'bigsquid' | 'bass'
 * @param {number} params.pullKgf - Current fish pull force in kgf
 * @param {number} params.dragLimitKgf - Current effective drag limit in kgf
 * @param {number} params.slipSpeedMs - Current line payout speed in m/s
 * @param {number} [params.lineLeftM] - Remaining braid on spool in metres
 * @returns {{ code: 'ready' | 'empty' | 'low-spool' | 'tear-risk' | 'atd-slip' | 'high-tension' | 'steady-hold' | 'drag-screaming' | 'heavy-load' | 'near-slip' | 'holding-firm', pct: number, label: string, level: 'calm' | 'optimal' | 'hot' | 'danger' }}
 */
export function computeTensionState({
  species = 'bigsquid',
  pullKgf = 0,
  dragLimitKgf = 1,
  slipSpeedMs = 0,
  lineLeftM = Infinity,
} = {}) {
  const pull = Math.max(0, Number(pullKgf) || 0);
  const limit = Math.max(0.1, Number(dragLimitKgf) || 0.1);
  const slip = Math.max(0, Number(slipSpeedMs) || 0);
  const lineLeft = lineLeftM === undefined || lineLeftM === null ? Infinity : Number(lineLeftM);
  const slipping = slip > 0.02;
  const squid = isSquidSpecies(species);

  if (Number.isFinite(lineLeft) && lineLeft < 10) {
    const empty = lineLeft <= 0.05;
    return {
      code: empty ? 'empty' : 'low-spool',
      pct: clampPct(empty ? 100 : 88 + (10 - Math.max(0, lineLeft)) * 1.2),
      label: empty ? 'Spool empty!' : 'Low spool!',
      level: 'danger',
    };
  }

  if (squid) {
    if (pull > 3.2 && !slipping) {
      return {
        code: 'tear-risk',
        pct: clampPct(82 + (pull - 3.2) * 8),
        label: 'Tentacle tear risk!',
        level: 'danger',
      };
    }
    if (slipping) {
      return {
        code: 'atd-slip',
        pct: clampPct(Math.max(58, Math.min(92, 64 + slip * 6))),
        label: 'Smooth ATD slip',
        level: 'optimal',
      };
    }
    if (pull > 2.2) {
      return {
        code: 'high-tension',
        pct: clampPct(Math.max(60, (pull / Math.max(limit, 3.2)) * 80)),
        label: 'High tension',
        level: 'hot',
      };
    }
    if (pull > 0.1) {
      return {
        code: 'steady-hold',
        pct: clampPct(Math.max(10, Math.min(62, (pull / limit) * 65))),
        label: 'Steady hold',
        level: 'calm',
      };
    }
    return { code: 'ready', pct: 0, label: 'Ready', level: 'calm' };
  }

  // Sea Bass, Tuna, and general hard-fighting pelagic fish
  const tuna = isTunaSpecies(species);
  if (slipping) {
    return {
      code: 'drag-screaming',
      pct: clampPct(Math.max(62, Math.min(95, 68 + slip * (tuna ? 2.6 : 5)))),
      label: 'Drag screaming!',
      level: 'optimal',
    };
  }
  const heavyThreshold = tuna ? 18.0 : 6.5;
  if (pull > heavyThreshold) {
    return {
      code: 'heavy-load',
      pct: clampPct(78 + (pull - heavyThreshold) * (tuna ? 2.2 : 4)),
      label: 'Heavy load',
      level: 'hot',
    };
  }
  if (pull > 0.1) {
    const ratio = pull / limit;
    if (ratio >= 0.85) {
      return {
        code: 'near-slip',
        pct: clampPct(Math.min(86, ratio * 82)),
        label: 'Near slip',
        level: 'hot',
      };
    }
    return {
      code: 'holding-firm',
      pct: clampPct(Math.max(10, Math.min(72, ratio * 75))),
      label: 'Holding firm',
      level: 'calm',
    };
  }

  return { code: 'ready', pct: 0, label: 'Ready', level: 'calm' };
}

/**
 * Evaluates the outcome of a completed Drag Demo run into a playful verdict card.
 *
 * @param {object} params
 * @param {string} params.species - 'squid' | 'bigsquid' | 'bass'
 * @param {number} params.peakPull - Peak pull force in kgf
 * @param {number} params.dragSetting - Configured full-spool drag setting in kgf
 * @param {number} params.netOut - Net line out in metres (negative means net retrieved)
 * @param {number} params.grossOut - Total line paid out by drag slip in metres
 * @param {string} params.status - Final drag status string
 * @param {number | null} [params.fishDistM] - Remaining hooked fish distance in metres
 * @returns {{ code: 'landed' | 'landed-close' | 'spooled' | 'tear-risk' | 'locked', title: string, detail: string, tone: 'win' | 'warn' | 'lose', badgeId: string | null, params: { species: string, peak: number, setting: number, gross: number, net: number, fishDist: number | null } }}
 */
export function evaluateFightVerdict({
  species = 'bigsquid',
  peakPull = 0,
  dragSetting = 1,
  netOut = 0,
  grossOut = 0,
  status = 'Holding',
  fishDistM,
} = {}) {
  const peak = Math.max(0, Number(peakPull) || 0);
  const setting = Math.max(0, Number(dragSetting) || 0);
  const gross = Math.max(0, Number(grossOut) || 0);
  const net = Number(netOut) || 0;
  const rawFishDist = fishDistM === undefined || fishDistM === null ? null : Number(fishDistM);
  const fishDist = rawFishDist !== null && Number.isFinite(rawFishDist) ? Math.max(0, rawFishDist) : null;
  const squid = isSquidSpecies(species);
  const tuna = isTunaSpecies(species);
  const speciesBadge = tuna ? 'tuna-slayer' : species === 'bass' ? 'trophy-bass' : 'squid-tamer';
  const params = { species, peak, setting, gross, net, fishDist };

  if (status === 'Line exhausted') {
    return {
      code: 'spooled',
      title: 'Spooled!',
      detail: `The spool emptied under a ${peak.toFixed(1)} kgf run. Dial the drag up a notch or start with more braid.`,
      tone: 'lose',
      badgeId: null,
      params,
    };
  }

  if (fishDist !== null && fishDist <= 0.6) {
    return {
      code: 'landed-close',
      title: 'Landed at boatside!',
      detail: squid
        ? (gross >= 0.05
            ? `Brought the catch right to boatside (${fishDist.toFixed(1)} m) after cushioning a ${peak.toFixed(1)} kgf jet with ${gross.toFixed(1)} m of smooth ATD slip.`
            : `Brought the catch right to boatside (${fishDist.toFixed(1)} m) while holding steady against a ${peak.toFixed(1)} kgf run.`)
        : (gross >= 0.05
            ? `Reeled the catch all the way to boatside (${fishDist.toFixed(1)} m), absorbing a ${peak.toFixed(1)} kgf surge with ${gross.toFixed(1)} m of ATD slip.`
            : `Reeled the catch all the way to boatside (${fishDist.toFixed(1)} m), holding solid against a ${peak.toFixed(1)} kgf surge.`),
      tone: 'win',
      badgeId: speciesBadge,
      params,
    };
  }

  if (squid && setting > 3.5 && gross < 0.05) {
    return {
      code: 'tear-risk',
      title: 'Too tight for squid!',
      detail: `At ${setting.toFixed(1)} kgf the spool stayed locked. Soft squid tentacles need smooth ATD slip (try 0.8–2.5 kgf) so jets don't rip the hook free.`,
      tone: 'warn',
      badgeId: null,
      params,
    };
  }

  if (gross >= 0.05) {
    const retrievedNote = net < -0.05 ? ` and gained ${Math.abs(net).toFixed(1)} m back` : '';
    return {
      code: 'landed',
      title: 'Clean catch!',
      detail: squid
        ? `ATD slipped ${gross.toFixed(1)} m to cushion a ${peak.toFixed(1)} kgf jet${retrievedNote} with tentacles intact.`
        : `Smooth drag slip (${gross.toFixed(1)} m) tamed a ${peak.toFixed(1)} kgf surge${retrievedNote}.`,
      tone: 'win',
      badgeId: speciesBadge,
      params,
    };
  }

  return {
    code: 'locked',
    title: 'Held solid',
    detail: !squid
      ? `Drag held a ${peak.toFixed(1)} kgf surge cleanly without giving line.`
      : `Held ${peak.toFixed(1)} kgf on a gentle run. Ease the drag slightly to watch the ATD washers cushion a harder jet.`,
    tone: 'win',
    badgeId: !squid ? speciesBadge : null,
    params,
  };
}

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) return explicitStorage;
  try {
    return globalThis && globalThis.localStorage ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Creates a persistent (or in-memory) playground tracker for part discovery,
 * badge unlocks, and landed catches.
 *
 * @param {object} [options]
 * @param {number} [options.totalParts=53]
 * @param {Storage | null} [options.storage]
 */
export function createPlayground({ totalParts = 53, storage } = {}) {
  const total = Math.max(1, Number(totalParts) || 53);
  const store = resolveStorage(storage);
  const discovered = new Set();
  const unlocked = new Set();
  let catches = 0;

  function load() {
    if (!store || typeof store.getItem !== 'function') return;
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.discovered)) {
        parsed.discovered.forEach((id) => {
          if (typeof id === 'string' && id) discovered.add(id);
        });
      }
      if (Array.isArray(parsed.unlocked)) {
        parsed.unlocked.forEach((id) => {
          if (typeof id === 'string' && BADGE_BY_ID.has(id)) unlocked.add(id);
        });
      }
      if (Number.isFinite(parsed.catches) && parsed.catches >= 0) {
        catches = Math.floor(parsed.catches);
      }
    } catch {
      // Ignore malformed or blocked storage
    }
  }

  function save() {
    if (!store || typeof store.setItem !== 'function') return;
    try {
      store.setItem(
        STORAGE_KEY,
        JSON.stringify({
          discovered: Array.from(discovered),
          unlocked: Array.from(unlocked),
          catches,
        })
      );
    } catch {
      // Ignore quota or privacy-mode storage errors
    }
  }

  function getState() {
    return {
      discovered: Array.from(discovered),
      discoveredCount: discovered.size,
      totalParts: total,
      unlocked: Array.from(unlocked),
      unlockedCount: unlocked.size,
      totalBadges: BADGES.length,
      catches,
      badges: BADGES.map((badge) => ({
        ...badge,
        unlocked: unlocked.has(badge.id),
      })),
    };
  }

  function discoverPart(id) {
    if (typeof id !== 'string' || !id) {
      return { isNew: false, count: discovered.size, total };
    }
    const isNew = !discovered.has(id);
    if (isNew) {
      discovered.add(id);
      save();
    }
    return { isNew, count: discovered.size, total };
  }

  function unlock(badgeId) {
    const badge = BADGE_BY_ID.get(badgeId);
    if (!badge || unlocked.has(badgeId)) return null;
    unlocked.add(badgeId);
    save();
    return { ...badge };
  }

  function recordCatch(verdict, extra) {
    if (verdict && verdict.tone === 'win') {
      catches += 1;
    }
    const badge = verdict && verdict.badgeId ? unlock(verdict.badgeId) : null;
    const pumps = Math.max(
      Number(verdict && verdict.pumpCount) || 0,
      Number(extra && extra.pumpCount) || 0
    );
    const pumpBadge = verdict && verdict.tone === 'win' && pumps >= 2 ? unlock('pump-master') : null;
    save();
    return { badge: badge || pumpBadge, extraBadge: badge ? pumpBadge : null, catches };
  }

  function reset() {
    discovered.clear();
    unlocked.clear();
    catches = 0;
    if (store && typeof store.removeItem === 'function') {
      try {
        store.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    } else {
      save();
    }
    return getState();
  }

  load();

  return {
    discoverPart,
    unlock,
    recordCatch,
    getState,
    reset,
  };
}
