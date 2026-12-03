// Pure, DOM-free bending physics for the Daiwa 24 Emeraldas AIR 83ML eging rod.
// Units: centimetres (cm) for geometry, kilogram-force (kgf) for line tension, seconds (s) for time.

export const ROD_LENGTH_CM = 74;
export const ROD_ORIGIN_X = 8.0;
export const ROD_ORIGIN_Y = 8.95;

// Rod elevation (pitch) bounds and angling zones in degrees (0 = horizontal, 85 = vertical high-stick).
// Pivot sits at the angler's forearm / rear grip behind the reel seat so the butt stays well above WATER_Y (-13.5).
export const ROD_PITCH_MIN_DEG = 0;
export const ROD_PITCH_MAX_DEG = 85;
export const ROD_PITCH_DEFAULT_DEG = 35;
export const ROD_PITCH_SWEET_MIN_DEG = 35;
export const ROD_PITCH_SWEET_MAX_DEG = 65;
export const ROD_PITCH_LOW_SHOCK_DEG = 12;
export const ROD_PITCH_HIGH_STICK_DEG = 75;
export const ROD_PITCH_PIVOT_X = -10.0;
export const ROD_PITCH_PIVOT_Y = ROD_ORIGIN_Y;

// Critically damped angler-arm pitch responsiveness (rad/s): fast, tactile, zero overshoot.
const PITCH_OMEGA = 14.0;
// Real 8'3" eging rod effective lever length for pump distance calculation (metres).
const PUMP_ROD_LEVER_M = 2.51;

// Authentic 9-guide spacing along normalized flexible blank arc length u in [0, 1].
// Guide 0 is the double-foot AGS stripping guide; Guides 1..7 are single-foot AGS runners;
// Guide 8 is the Fuji Titanium SiC tip-top.
export const GUIDE_U = Object.freeze([0.22, 0.35, 0.47, 0.58, 0.68, 0.77, 0.85, 0.93, 1.0]);

// Carbon ML blank spring-mass recovery parameters:
// Natural frequency ~3.0 Hz with crisp underdamped recovery (zeta = 0.56 -> ~12% subtle tip rebound).
const OMEGA_N = 19.0;
const ZETA = 0.56;
const ALPHA = ZETA * OMEGA_N;
const OMEGA_D = OMEGA_N * Math.sqrt(1 - ZETA * ZETA);

// Normalized curvature-integral shape basis constants for fast-regular ML eging action:
// - Fast tip basis peaks in curvature near u ~ 0.82 (light squid pulls load the tip first).
// - Progressive parabolic basis shifts peak curvature toward u ~ 0.54 (V-JOINT mid-blank reserve).
const TIP_BASIS_NORM = 1 / 2.6 - 0.35 / 3.6;
const PARA_BASIS_NORM = 1 / 1.75 - 0.65 / 2.75;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

// ML tip deflection calibration (degrees):
//   0.0 kgf ->  2.5 deg (natural resting gravity droop)
//   1.2 kgf -> 32.4 deg (Squid: supple fast tip flex)
//   2.6 kgf -> 58.1 deg (Big Squid: progressive upper-mid arc)
//   5.0 kgf -> 81.6 deg (Sea Bass: deep parabolic mid-blank arc)
//  10.0 kgf -> 99.6 deg (smooth atan saturation, bounded < 115 deg, never folds backwards)
const REST_DROOP_DEG = 2.5;
const TIP_SPAN_DEG = 118.0;
const LOAD_SCALE_KGF = 2.85;
const PARA_SHIFT_KGF = 2.8;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function finiteOr(v, fallback) {
  return Number.isFinite(v) ? v : fallback;
}

/**
 * Exact closed-form damped harmonic spring-mass step for rod load dynamics.
 * Unconditionally stable for arbitrarily large dt (never explodes or produces NaN).
 *
 * @param {{ load?: number, vel?: number } | null | undefined} state
 * @param {number} targetPullKgf
 * @param {number} dt
 * @returns {{ load: number, vel: number }}
 */
export function stepRodDynamics(state, targetPullKgf, dt, out = null) {
  const curLoad = state && Number.isFinite(state.load) ? state.load : 0;
  const curVel = state && Number.isFinite(state.vel) ? state.vel : 0;
  const target = Math.max(0, finiteOr(targetPullKgf, 0));
  const stepDt = finiteOr(dt, 0);

  let nextLoad = curLoad;
  let nextVel = curVel;

  if (stepDt > 0) {
    const decayArg = ALPHA * stepDt;
    if (decayArg > 40) {
      // Exponential envelope is < 4.3e-18; snap cleanly to equilibrium without precision loss.
      nextLoad = target;
      nextVel = 0;
    } else {
      const e0 = curLoad - target;
      const a = e0;
      const b = (curVel + ALPHA * e0) / OMEGA_D;
      const env = Math.exp(-decayArg);
      const phase = OMEGA_D * stepDt;
      const cs = Math.cos(phase);
      const sn = Math.sin(phase);

      const err = env * (a * cs + b * sn);
      nextLoad = target + err;
      nextVel = env * ((-ALPHA * a + OMEGA_D * b) * cs - (ALPHA * b + OMEGA_D * a) * sn);
    }
  }

  if (out) {
    out.load = nextLoad;
    out.vel = nextVel;
    return out;
  }

  return {
    load: nextLoad,
    vel: nextVel,
  };
}

function evalTheta(u, thetaTipRad, paraMix) {
  const fTip = (Math.pow(u, 2.6) / 2.6 - (0.35 * Math.pow(u, 3.6)) / 3.6) / TIP_BASIS_NORM;
  const fPara = (Math.pow(u, 1.75) / 1.75 - (0.65 * Math.pow(u, 2.75)) / 2.75) / PARA_BASIS_NORM;
  return thetaTipRad * ((1 - paraMix) * fTip + paraMix * fPara);
}

function evalPsi(u, yawTipRad) {
  return yawTipRad === 0 ? 0 : yawTipRad * Math.pow(u, 1.65);
}

/**
 * Computes the inextensible 3D bent centerline of the flexible rod blank via midpoint-rule
 * arc-length integration. Total arc length is strictly preserved at lengthCm for all loads.
 *
 * Coordinate frame:
 * - Origin at (originX, originY, 0), clamped horizontal along +X.
 * - Vertical bend arcs downward into -Y.
 * - Lateral pull deflects the flexible tip along +Z / -Z matching the sign of lateralPull.
 * - (tx, ty, tz) is the unit tangent along the blank from butt to tip.
 * - (nx, ny, nz) is the unit downward normal (points along (0, -1, 0) toward guides when straight).
 *
 * @param {object} [params]
 * @param {number} [params.pullKgf=0]
 * @param {number} [params.lateralPull=0]
 * @param {number} [params.segments=40]
 * @param {number} [params.lengthCm=ROD_LENGTH_CM]
 * @param {number} [params.originX=ROD_ORIGIN_X]
 * @param {number} [params.originY=ROD_ORIGIN_Y]
 * @param {{ points: Array<object>, tipAngleDeg: number, tipDropCm: number } | null} [params.out]
 * @returns {{ points: Array<{ x: number, y: number, z: number, u: number, tx: number, ty: number, tz: number, nx: number, ny: number, nz: number }>, tipAngleDeg: number, tipDropCm: number }}
 */
export function computeRodCurve(params = {}) {
  const pullKgf = Math.max(0, finiteOr(params.pullKgf, 0));
  const lateralPull = clamp(finiteOr(params.lateralPull, 0), -1, 1);
  const rawSegs = Math.round(finiteOr(params.segments, 40));
  const segments = Math.max(4, rawSegs);
  const lengthCm = Math.max(1e-3, finiteOr(params.lengthCm, ROD_LENGTH_CM));
  const originX = finiteOr(params.originX, ROD_ORIGIN_X);
  const originY = finiteOr(params.originY, ROD_ORIGIN_Y);
  const loadScale = Math.max(0.2, finiteOr(params.loadScaleKgf, LOAD_SCALE_KGF));
  const paraShift = Math.max(0.2, finiteOr(params.paraShiftKgf, PARA_SHIFT_KGF * (loadScale / LOAD_SCALE_KGF)));
  const out = params.out || null;

  const thetaTipDeg = REST_DROOP_DEG + (2 / Math.PI) * TIP_SPAN_DEG * Math.atan(pullKgf / loadScale);
  const thetaTipRad = thetaTipDeg * DEG_TO_RAD;
  const paraMix = Math.tanh(pullKgf / paraShift);
  // Subtle lateral sweep along the supple tip (active across light and heavy loads).
  const yawTipRad = lateralPull * (0.15 + 0.13 * Math.tanh(pullKgf / 2.2));

  const ds = lengthCm / segments;
  const count = segments + 1;

  let points;
  if (out && Array.isArray(out.points) && out.points.length === count) {
    points = out.points;
  } else {
    points = new Array(count);
    for (let i = 0; i < count; i++) {
      points[i] = { x: 0, y: 0, z: 0, u: 0, tx: 1, ty: 0, tz: 0, nx: 0, ny: -1, nz: 0 };
    }
  }

  // Clamped horizontal base point at u = 0
  let x = originX;
  let y = originY;
  let z = 0;

  const p0 = points[0];
  p0.x = x;
  p0.y = y;
  p0.z = z;
  p0.u = 0;
  p0.tx = 1;
  p0.ty = 0;
  p0.tz = 0;
  p0.nx = 0;
  p0.ny = -1;
  p0.nz = 0;

  for (let i = 1; i <= segments; i++) {
    // Midpoint tangent guarantees exact step length ds (||t_mid|| === 1 identically)
    const uMid = (i - 0.5) / segments;
    const thMid = evalTheta(uMid, thetaTipRad, paraMix);
    const psiMid = evalPsi(uMid, yawTipRad);
    const cosPsiMid = Math.cos(psiMid);
    const sinPsiMid = Math.sin(psiMid);
    const cosThMid = Math.cos(thMid);
    const sinThMid = Math.sin(thMid);

    x += cosPsiMid * cosThMid * ds;
    y += -cosPsiMid * sinThMid * ds;
    z += sinPsiMid * ds;

    // Exact orthonormal tangent and downward normal at endpoint u_i
    const u = i / segments;
    const thEnd = evalTheta(u, thetaTipRad, paraMix);
    const psiEnd = evalPsi(u, yawTipRad);
    const cosPsi = Math.cos(psiEnd);
    const sinPsi = Math.sin(psiEnd);
    const cosTh = Math.cos(thEnd);
    const sinTh = Math.sin(thEnd);

    const pt = points[i];
    pt.x = x;
    pt.y = y;
    pt.z = z;
    pt.u = u;
    pt.tx = cosPsi * cosTh;
    pt.ty = -cosPsi * sinTh;
    pt.tz = sinPsi;
    // Downward normal (-sin(theta), -cos(theta), 0) is strictly unit-length and orthogonal to t!
    pt.nx = -sinTh;
    pt.ny = -cosTh;
    pt.nz = 0;
  }

  const tipDropCm = originY - y;
  const result = out || { points, tipAngleDeg: 0, tipDropCm: 0 };
  result.points = points;
  result.tipAngleDeg = thetaTipRad * RAD_TO_DEG;
  result.tipDropCm = tipDropCm;
  return result;
}

/**
 * Linearly interpolates position and orthonormal (tangent, downward normal) frame at any u in [0, 1].
 *
 * @param {{ points: Array<{ x: number, y: number, z: number, tx: number, ty: number, tz: number, nx: number, ny: number, nz: number }> }} curve
 * @param {number} u
 * @param {object | null} [out]
 * @returns {{ x: number, y: number, z: number, tx: number, ty: number, tz: number, nx: number, ny: number, nz: number }}
 */
export function sampleRodCurve(curve, u, out = null) {
  const pts = curve.points;
  const last = pts.length - 1;
  const uc = clamp(finiteOr(u, 0), 0, 1);
  const scaled = uc * last;
  const i0 = Math.min(last, Math.floor(scaled));
  const i1 = Math.min(last, i0 + 1);
  const alpha = scaled - i0;
  const a = pts[i0];
  const b = pts[i1];

  const x = a.x + (b.x - a.x) * alpha;
  const y = a.y + (b.y - a.y) * alpha;
  const z = a.z + (b.z - a.z) * alpha;

  let tx = a.tx + (b.tx - a.tx) * alpha;
  let ty = a.ty + (b.ty - a.ty) * alpha;
  let tz = a.tz + (b.tz - a.tz) * alpha;
  const tLen = Math.hypot(tx, ty, tz) || 1;
  tx /= tLen;
  ty /= tLen;
  tz /= tLen;

  let nx = a.nx + (b.nx - a.nx) * alpha;
  let ny = a.ny + (b.ny - a.ny) * alpha;
  let nz = a.nz + (b.nz - a.nz) * alpha;
  // Re-orthogonalize downward normal against interpolated unit tangent
  const dot = nx * tx + ny * ty + nz * tz;
  nx -= dot * tx;
  ny -= dot * ty;
  nz -= dot * tz;
  const nLen = Math.hypot(nx, ny, nz) || 1;
  nx /= nLen;
  ny /= nLen;
  nz /= nLen;

  if (out) {
    out.x = x;
    out.y = y;
    out.z = z;
    out.tx = tx;
    out.ty = ty;
    out.tz = tz;
    out.nx = nx;
    out.ny = ny;
    out.nz = nz;
    return out;
  }

  return { x, y, z, tx, ty, tz, nx, ny, nz };
}

/**
 * Classifies a rod elevation angle (deg) into real angling zones:
 * - 'low'        (< 12 deg):  pointed at fish, minimal blank cushion
 * - 'mid'        (12..35 deg): wind-down / transition zone
 * - 'sweet'      (35..65 deg): optimal progressive shock-absorption & pump leverage
 * - 'warn'       (65..75 deg): approaching high-stick
 * - 'high-stick' (> 75 deg):  acute tip-overload hazard
 */
export function classifyRodPitch(pitchDeg) {
  const p = clamp(finiteOr(pitchDeg, ROD_PITCH_DEFAULT_DEG), ROD_PITCH_MIN_DEG, ROD_PITCH_MAX_DEG);
  if (p < ROD_PITCH_LOW_SHOCK_DEG) return 'low';
  if (p < ROD_PITCH_SWEET_MIN_DEG) return 'mid';
  if (p <= ROD_PITCH_SWEET_MAX_DEG) return 'sweet';
  if (p <= ROD_PITCH_HIGH_STICK_DEG) return 'warn';
  return 'high-stick';
}

/**
 * Computes effective perpendicular bending load on the blank as a function of rod pitch.
 * Pointing straight down the line (0 deg) straightens the blank; lifting into the 45-65 deg
 * fighting arc engages the full progressive carbon curve.
 */
export function effectiveRodLoadKgf(pullKgf, rodPitchDeg = ROD_PITCH_DEFAULT_DEG, lineBelowHorizDeg = 14) {
  const pull = Math.max(0, finiteOr(pullKgf, 0));
  if (pull === 0) return 0;
  const pitch = clamp(finiteOr(rodPitchDeg, ROD_PITCH_DEFAULT_DEG), ROD_PITCH_MIN_DEG, ROD_PITCH_MAX_DEG);
  const lineAngle = clamp(finiteOr(lineBelowHorizDeg, 14), 0, 75);
  const relRad = clamp((pitch + lineAngle) * DEG_TO_RAD, 0.08, Math.PI * 0.92);
  const scale = clamp(0.22 + 0.96 * Math.sin(relRad), 0.30, 1.18);
  return pull * scale;
}

/**
 * Exact closed-form critically damped step for angler rod elevation pitch (deg).
 * Unconditionally stable for any dt >= 0 and strictly overshoot-free.
 *
 * @param {{ deg?: number, vel?: number } | null | undefined} state
 * @param {number} targetDeg
 * @param {number} dt
 * @param {{ deg: number, vel: number } | null} [out]
 * @returns {{ deg: number, vel: number }}
 */
export function stepRodPitch(state, targetDeg, dt, out = null) {
  const curDeg = clamp(
    state && Number.isFinite(state.deg) ? state.deg : ROD_PITCH_DEFAULT_DEG,
    ROD_PITCH_MIN_DEG,
    ROD_PITCH_MAX_DEG
  );
  const curVel = state && Number.isFinite(state.vel) ? state.vel : 0;
  const target = clamp(finiteOr(targetDeg, ROD_PITCH_DEFAULT_DEG), ROD_PITCH_MIN_DEG, ROD_PITCH_MAX_DEG);
  const stepDt = finiteOr(dt, 0);

  let nextDeg = curDeg;
  let nextVel = curVel;

  if (stepDt > 0) {
    const decay = PITCH_OMEGA * stepDt;
    if (decay > 35) {
      nextDeg = target;
      nextVel = 0;
    } else {
      const e0 = curDeg - target;
      const c1 = e0;
      const c2 = curVel + PITCH_OMEGA * e0;
      const env = Math.exp(-decay);
      nextDeg = clamp(target + (c1 + c2 * stepDt) * env, ROD_PITCH_MIN_DEG, ROD_PITCH_MAX_DEG);
      nextVel = (c2 - PITCH_OMEGA * (c1 + c2 * stepDt)) * env;
      if ((nextDeg === ROD_PITCH_MIN_DEG && nextVel < 0) || (nextDeg === ROD_PITCH_MAX_DEG && nextVel > 0)) {
        nextVel = 0;
      }
    }
  }

  if (out) {
    out.deg = nextDeg;
    out.vel = nextVel;
    return out;
  }
  return { deg: nextDeg, vel: nextVel };
}

/**
 * Computes real-world Pump & Wind retrieval kinematics for the current frame:
 * - Lifting the rod during a rest window physically pulls the fish closer via rod leverage (liftGainM)
 * - Lowering the rod while holding Reel boosts line recovery speed (retrieveMultiplier up to 1.65x)
 * - Lifting against a hooked fish adds tactile rod bending load (pumpLoadKgf)
 */
export function computePumpStep({
  pitchDeg = ROD_PITCH_DEFAULT_DEG,
  pitchVelDegS = 0,
  reeling = false,
  running = false,
  fishDistM = 10,
  dt = 0,
} = {}) {
  const safeDt = Math.max(0, finiteOr(dt, 0));
  const pitch = clamp(finiteOr(pitchDeg, ROD_PITCH_DEFAULT_DEG), ROD_PITCH_MIN_DEG, ROD_PITCH_MAX_DEG);
  const vel = finiteOr(pitchVelDegS, 0);
  const dist = Math.max(0, finiteOr(fishDistM, 0));

  let liftGainM = 0;
  let retrieveMultiplier = 1.0;
  let pumpLoadKgf = 0;

  if (!running && dist > 0.5 && safeDt > 0) {
    if (vel > 2.0 && pitch >= 4 && pitch <= 74) {
      // Sweeping the rod tip upward pulls the fish closer using blank leverage
      const dRad = vel * safeDt * DEG_TO_RAD;
      const sinLeverage = Math.max(0.28, Math.sin(pitch * DEG_TO_RAD));
      liftGainM = Math.min(dist - 0.5, PUMP_ROD_LEVER_M * 0.72 * sinLeverage * dRad);
      pumpLoadKgf = clamp(vel / 55, 0, 1.0) * 0.85;
    }
    if (reeling) {
      if (vel < -2.0) {
        // Winding down as the rod lowers takes up pumped slack rapidly & cleanly
        retrieveMultiplier = 1.0 + clamp(-vel / 62, 0, 0.65);
      } else if (vel > 8.0) {
        // Winching directly while lifting is heavier on the handle
        retrieveMultiplier = 0.82;
      }
    }
  } else if (running && vel > 4.0) {
    // Lifting into a surging fish adds brief extra blank load
    pumpLoadKgf = clamp(vel / 75, 0, 0.55);
  }

  return {
    liftGainM: Math.max(0, liftGainM),
    retrieveMultiplier,
    pumpLoadKgf,
  };
}
