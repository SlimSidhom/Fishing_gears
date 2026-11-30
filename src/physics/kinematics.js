export const WRAP_EPSILON = 1e-8;

export function packRadius(metres, cap, r0, rFull) {
  if (!(cap > 0)) return r0;
  const fill = Math.max(0, Math.min(1, metres / cap));
  return Math.sqrt(r0 * r0 + fill * (rFull * rFull - r0 * r0));
}

export function sectionOf(metres, sectionLength, paletteLength) {
  if (!(sectionLength > 0) || !(paletteLength > 0)) return 0;
  const idx = Math.floor(metres / sectionLength) % paletteLength;
  return (idx + paletteLength) % paletteLength;
}

export function pickupPerTurnCm(gearRatio, radiusCm) {
  return Math.PI * 2 * gearRatio * radiusCm;
}

export function shouldTripBail(prevRotorAngle, nextRotorAngle, bailTargetOpen) {
  if (!bailTargetOpen) return false;
  const revolution = Math.PI * 2;
  return Math.floor(prevRotorAngle / revolution) < Math.floor(nextRotorAngle / revolution);
}

export function castReleaseFraction(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function castReleaseStep(elapsed, dt, duration, castLength) {
  const safeDuration = Math.max(1e-6, duration);
  const from = Math.max(0, Math.min(1, elapsed / safeDuration));
  const nextElapsed = Math.min(safeDuration, elapsed + Math.max(0, dt));
  const to = nextElapsed / safeDuration;
  const payoutM = Math.max(0, castLength) * (castReleaseFraction(to) - castReleaseFraction(from));
  return {
    nextElapsed,
    payoutM,
    done: to >= 1,
  };
}

export function stepLineInventory(currentM, cap, retrieveM, payoutM) {
  const safeRetrieve = Math.max(0, retrieveM || 0);
  const safePayout = Math.max(0, payoutM || 0);
  const paid = Math.min(safePayout, currentM + safeRetrieve);
  const retrieved = Math.min(safeRetrieve, cap - currentM + paid);
  const nextM = Math.max(0, Math.min(cap, currentM + retrieved - paid));
  const gain = nextM - currentM;
  return { nextM, retrieved, paid, gain };
}

// Fish distance from reel ONLY decreases when the user reels in (retrievedM > 0),
// and increases whenever line pays out off the spool (paidM > 0).
export function stepFightDistance(currentDistM, paidM, retrievedM) {
  const cur = Math.max(0, Number.isFinite(currentDistM) ? currentDistM : 0);
  const paid = Math.max(0, Number.isFinite(paidM) ? paidM : 0);
  const retrieved = Math.max(0, Number.isFinite(retrievedM) ? retrievedM : 0);
  return Math.max(0, cur + paid - retrieved);
}

// Constant rod-proportional world scale (~24 scene units per metre of braid, matching the
// 74-unit / 2.51 m Emeraldas AIR 83ML blank) so every metre paid out or reeled in moves
// the hooked fish the exact corresponding distance away from or toward the rod.
export const FIGHT_UNITS_PER_M = 24;
export const FIGHT_BOATSIDE_X = 84;
export const FIGHT_BOATSIDE_M = 0.5;

export function fightDistanceToX(fishDistM) {
  const dist = Math.max(FIGHT_BOATSIDE_M, Number.isFinite(fishDistM) ? fishDistM : 10);
  return FIGHT_BOATSIDE_X + (dist - FIGHT_BOATSIDE_M) * FIGHT_UNITS_PER_M;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createWrapState() {
  return { wraps: [], wrapTip: null, wrapDirty: false, wrapNeedsStart: false };
}

export function clearWrapState(state) {
  state.wraps.length = 0;
  state.wrapTip = null;
  state.wrapNeedsStart = false;
  state.wrapDirty = true;
}

export function recordWraps(state, prevM, nextM, prevAngle, nextAngle, prevOscX, nextOscX, opts) {
  const { rx, sectionLength, wrapMetres, wrapStep } = opts;
  if (nextM === prevM) return;
  state.wrapDirty = true;

  if (nextM < prevM) {
    if (!state.wrapTip) return;
    let later = state.wrapTip;
    while (state.wraps.length && state.wraps[state.wraps.length - 1].m > nextM) {
      later = state.wraps.pop();
    }
    const earlier = state.wraps[state.wraps.length - 1];
    if (!earlier || later.breakBefore) {
      state.wrapTip = earlier || null;
    } else {
      const t = later.m === earlier.m ? 0 : (nextM - earlier.m) / (later.m - earlier.m);
      state.wrapTip = {
        m: nextM,
        angle: lerp(earlier.angle, later.angle, t),
        x: lerp(earlier.x, later.x, t),
      };
    }
    state.wrapNeedsStart = true;
    return;
  }

  if (!state.wrapTip || state.wrapNeedsStart) {
    if (state.wrapTip && (!state.wraps.length || state.wrapTip.m > state.wraps[state.wraps.length - 1].m)) {
      state.wraps.push(state.wrapTip);
    }
    const start = { m: prevM, angle: prevAngle, x: rx - prevOscX, breakBefore: state.wraps.length > 0 };
    state.wraps.push(start);
    state.wrapNeedsStart = false;
  }

  const angleChange = nextAngle - prevAngle;
  const metresAdded = nextM - prevM;
  let grid = (Math.floor((prevAngle + WRAP_EPSILON) / wrapStep) + 1) * wrapStep;
  let colour = (Math.floor((prevM + WRAP_EPSILON) / sectionLength) + 1) * sectionLength;

  for (;;) {
    const atGrid = angleChange > 0 ? (grid - prevAngle) / angleChange : Infinity;
    const atColour = (colour - prevM) / metresAdded;
    if (grid > nextAngle + WRAP_EPSILON && colour > nextM + WRAP_EPSILON) break;
    const f = Math.min(1, atGrid, atColour);
    const oscX = lerp(prevOscX, nextOscX, f);
    state.wraps.push({
      m: prevM + metresAdded * f,
      angle: prevAngle + angleChange * f,
      x: rx - oscX,
    });
    if (atGrid <= atColour) grid += wrapStep;
    if (atColour <= atGrid) colour += sectionLength;
  }

  state.wrapTip = { m: nextM, angle: nextAngle, x: rx - nextOscX };

  let old = 0;
  while (old + 1 < state.wraps.length && state.wraps[old + 1].m < nextM - wrapMetres) old++;
  if (old) state.wraps.splice(0, old);
}
