import * as T from '../vendor/three.module.min.js';
import { advanceDrag, dragLimit } from './physics/reel-physics.js';
import {
  FIGHT_UNITS_PER_M,
  WRAP_EPSILON,
  castReleaseStep,
  clearWrapState,
  createWrapState,
  packRadius as calcPackRadius,
  pickupPerTurnCm,
  recordWraps as recordWrapPoints,
  sectionOf as calcSectionOf,
  shouldTripBail,
  stepFightDistance,
  stepLineInventory,
} from './physics/kinematics.js';
import {
  LANDED_DIST_M,
  beginFightSurge,
  createFightChallenge,
  enterFightRest,
  isTunaSpecies,
  resetFightChallenge,
  stepFightChallenge,
} from './physics/fight-challenge.js';
import {
  addCameraTrauma,
  consumeFixedSteps,
  createGameFeelState,
  resetGameFeel,
  stepGameFeelVisuals,
  triggerHitStop,
  triggerPumpCallout,
} from './physics/game-feel.js';
import { createSceneContext } from './engine/scene.js';
import { createAudioEngine } from './engine/audio.js';
import {
  DRAG_CHART_LEFT,
  DRAG_CHART_RIGHT,
  drawDepthChart,
  drawDragChart as renderDragChart,
} from './ui/chart.js';
import {
  computeTensionState,
  createPlayground,
  evaluateFightVerdict,
} from './ui/gamification.js';
import {
  LANG_STORAGE_KEY,
  createI18n,
  getInitialLang,
} from './ui/i18n.js';
import {
  DEFAULT_REEL_ID,
  STELLA_SCHEMATIC_URL,
  getReelMeta,
  isValidReelId,
  resolveReelId,
} from './reels/catalog.js';
import {
  DRAG_SHIFT as EMERALDAS_DRAG_SHIFT,
  FISH as EMERALDAS_FISH,
  GROUPS as EMERALDAS_GROUPS,
  REEL_SPEC as EMERALDAS_SPEC,
  STRIP_STEPS as EMERALDAS_STRIP_STEPS,
  buildEmeraldasAir,
  fishPull,
} from './reels/emeraldas-air.js';
import {
  STELLA_DRAG_SHIFT,
  STELLA_FISH,
  STELLA_GROUPS,
  STELLA_SPEC,
  STELLA_STRIP_STEPS,
  buildStellaSW14000XG,
} from './reels/stella-sw-14000xg.js';
import { createEmeraldasRod } from './reels/emeraldas-rod.js';
import {
  ROD_PITCH_DEFAULT_DEG,
  ROD_PITCH_MAX_DEG,
  ROD_PITCH_MIN_DEG,
  ROD_PITCH_PIVOT_X,
  ROD_PITCH_PIVOT_Y,
  classifyRodPitch,
  computePumpStep,
  stepRodPitch,
} from './physics/rod-bend.js';
import { createMarineLife } from './reels/marine-life.js';

const canvas = document.getElementById('stage');
const app = document.getElementById('app');
const scaleEl = document.getElementById('scale');
const lineEl = document.getElementById('linechip');
const lineText = document.getElementById('line-m');
const lineReset = document.getElementById('line-reset');
const lineSw = document.getElementById('line-sw');
const detail = document.getElementById('detail');
const list = document.getElementById('parts');
const pinsEl = document.getElementById('pins');
const tip = document.getElementById('tip');
const castButton = document.getElementById('btn-cast');
const explodeInput = document.getElementById('explode');
const cutInput = document.getElementById('cut');
const speedInput = document.getElementById('speed');
const speedOut = document.getElementById('speed-out');
const stepButton = document.getElementById('btn-step');
const pickupReadout = document.getElementById('pickup-readout');
const drivetrainReadout = document.getElementById('drivetrain-readout');
const langBtn = document.getElementById('btn-lang');
const reelsBtn = document.getElementById('btn-reels');
const reelSelectorEl = document.getElementById('reel-selector');
const rsCloseBtn = document.getElementById('rs-close');
const rsLangBtn = document.getElementById('rs-lang-btn');
const heroBrandEl = document.getElementById('hero-brand');
const heroTechEl = document.getElementById('hero-tech');
const heroWordEl = document.getElementById('hero-word');
const heroAccentEl = document.getElementById('hero-accent');
const heroSubtitleEl = document.getElementById('hero-subtitle');
const specWeightEl = document.getElementById('spec-weight');
const specRatioEl = document.getElementById('spec-ratio');
const specRetrieveEl = document.getElementById('spec-retrieve');
const specDragEl = document.getElementById('spec-drag');
const specBearingsEl = document.getElementById('spec-bearings');
const disclaimerNoteEl = document.getElementById('disclaimer-note');
const themeBtn = document.getElementById('btn-theme');
const themeLabel = document.getElementById('theme-label');
const badgesBtn = document.getElementById('btn-badges');
const badgesPop = document.getElementById('badges-pop');
const badgesClose = document.getElementById('badges-close');
const badgesReset = document.getElementById('badges-reset');
const partsProgressEl = document.getElementById('parts-progress');
const partsBarEl = document.getElementById('parts-bar');
const badgesCountEl = document.getElementById('badges-count');
const catchCountEl = document.getElementById('catch-count');
const popPartsTextEl = document.getElementById('pop-parts-text');
const popPartsPctEl = document.getElementById('pop-parts-pct');
const popPartsBarEl = document.getElementById('pop-parts-bar');
const badgeGridEl = document.getElementById('badge-grid');
const dockEl = document.getElementById('dock');
const toastEl = document.getElementById('toast');
const dangerVignetteEl = document.getElementById('danger-vignette');
const fightHudPillEl = document.getElementById('fight-hud-pill');
const pumpCalloutEl = document.getElementById('pump-callout');
const rodPitchHudEl = document.getElementById('rod-pitch-hud');
const rpDegEl = document.getElementById('rp-deg');
const rpZoneEl = document.getElementById('rp-zone');
const rpTrackEl = document.getElementById('rp-track');
const rpFillEl = document.getElementById('rp-fill');
const rpThumbEl = document.getElementById('rp-thumb');
const rpUpBtn = document.getElementById('rp-up');
const rpDownBtn = document.getElementById('rp-down');
const rpPumpBtn = document.getElementById('rp-pump');
const fightOverlayEl = document.getElementById('fight-overlay');
const foKicker = document.getElementById('fo-kicker');
const foTitle = document.getElementById('fo-title');
const foReason = document.getElementById('fo-reason');
const foStats = document.getElementById('fo-stats');
const foTip = document.getElementById('fo-tip');
const foRetry = document.getElementById('fo-retry');
const foDismiss = document.getElementById('fo-dismiss');
const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

drawDepthChart(document.getElementById('chart'));

const ctx = createSceneContext({ canvas, app, scaleEl, lineEl });
if (ctx) {
  initViewer(ctx);
}

function initViewer(ctx) {
  const {
    renderer,
    scene,
    camera,
    cur,
    goal,
    home,
    view,
    R_MAX,
    fitRadius,
    nearestAngle,
    applyCamera,
    snap,
    computeHome,
    goHome,
    frameParts,
    flyTo,
    pan,
    zoom,
    resize,
    updateScale,
    setStudioFloor,
    setTheme: setSceneTheme,
  } = ctx;

  const urlParams = new URLSearchParams(window.location.search);
  const requestedReel = urlParams.get('reel');
  const hasExplicitReel = isValidReelId(requestedReel);
  const activeReelId = hasExplicitReel ? resolveReelId(requestedReel) : DEFAULT_REEL_ID;
  const autoStartDemo = urlParams.get('demo') === '1';
  const reelMeta = getReelMeta(activeReelId);
  const isStella = activeReelId === 'stella-sw-14000xg';
  document.documentElement.dataset.reel = activeReelId;

  const REEL_SPEC = isStella ? STELLA_SPEC : EMERALDAS_SPEC;
  const GROUPS = isStella ? STELLA_GROUPS : EMERALDAS_GROUPS;
  const STRIP_STEPS = isStella ? STELLA_STRIP_STEPS : EMERALDAS_STRIP_STEPS;
  const DRAG_SHIFT = isStella ? STELLA_DRAG_SHIFT : EMERALDAS_DRAG_SHIFT;
  const FISH = isStella ? STELLA_FISH : EMERALDAS_FISH;

  const {
    gearRatio: GEAR_RATIO,
    oscRatio: OSC_RATIO,
    kb: KB,
    arm: ARM,
    handleRest: HANDLE_REST,
    rotorRest: ROTOR_REST,
    stroke: STROKE,
    guideX: GUIDE_X,
    guideY: GUIDE_Y,
    rx: RX,
    ry: RY,
    rollerTilt: ROLLER_TILT,
    rollerRadius: ROLLER_RADIUS,
    groove: GROOVE,
    bailOpen: BAIL_OPEN,
    dragTeeth: DRAG_TEETH,
    lineCap: LINE_CAP,
    lineStart: LINE_START,
    lineR0: LINE_R0,
    lineRFull: LINE_R_FULL,
    braidSectionM: SECTION,
    braidColors: BRAID,
    braidNames: BRAID_NAMES,
  } = REEL_SPEC;

  const PACK_X = REEL_SPEC.packX ?? 4.55;
  const PACK_LEN = REEL_SPEC.packLen ?? 1.4;
  const LIP_X = REEL_SPEC.lipX ?? 5.49;
  const LIP_RADIUS = REEL_SPEC.lipRadius ?? 2.36;
  const WRAP_TIP_X = REEL_SPEC.wrapTipX ?? 5.05;
  const ROD_ORIGIN_X = REEL_SPEC.rodOriginX ?? 8.0;
  const ROD_ORIGIN_Y = REEL_SPEC.rodOriginY ?? ROD_PITCH_PIVOT_Y;
  const PITCH_PIVOT_X = ROD_PITCH_PIVOT_X;
  const PITCH_PIVOT_Y = ROD_ORIGIN_Y;

  const reel = isStella ? buildStellaSW14000XG(scene) : buildEmeraldasAir(scene);
  const {
    root,
    ghostGroup,
    osc,
    rotorSpin,
    handleSpin,
    oscSpin,
    bailPivot,
    rollerSpin,
    axes,
    parts: P,
    info: INFO,
    order: ORDER,
    pickables,
    stepOf: STEP_OF,
  } = reel;

  const i18n = createI18n(getInitialLang());

  function moveRoller(signedTravelM) {
    rollerSpin.rotation.z = (rollerSpin.rotation.z + (signedTravelM * 100) / ROLLER_RADIUS) % (Math.PI * 2);
  }

  /* --------------------------------------------------------------- theme */
  let currentTheme = 'light';
  try {
    const saved = localStorage.getItem('reel-theme');
    if (saved === 'dark' || saved === 'light') currentTheme = saved;
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) currentTheme = 'dark';
  } catch (e) {}

  function applyTheme(theme, persist = false) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = currentTheme;
    if (persist) {
      try { localStorage.setItem('reel-theme', currentTheme); } catch (e) {}
    }
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(currentTheme === 'dark'));
    if (themeLabel) themeLabel.textContent = currentTheme === 'dark' ? i18n.t('themeDark') : i18n.t('themeLight');
    if (setSceneTheme) setSceneTheme(currentTheme);
    if (state && state.demo) drawDragChart();
  }

  /* -------------------------------------------------------- line on the reel */
  const LINE = {
    m: LINE_START,
    cap: LINE_CAP,
    r0: LINE_R0,
    rFull: LINE_R_FULL,
    phase: 0,
    relativeAngle: ROTOR_REST,
    oscX: 0,
    velocity: 0,
  };

  function packRadius(metres) {
    return calcPackRadius(metres === undefined ? LINE.m : metres, LINE.cap, LINE.r0, LINE.rFull);
  }
  function sectionOf(m) {
    return calcSectionOf(m, SECTION, BRAID.length);
  }

  const lineGroup = new T.Group();
  root.add(lineGroup);
  const segGeo = new T.CylinderGeometry(1, 1, 1, 10, 1, true);
  const pieces = [];
  for (let i = 0; i < 132; i++) {
    const pc = new T.Mesh(segGeo, new T.MeshStandardMaterial({ roughness: 0.55 }));
    lineGroup.add(pc);
    pieces.push(pc);
  }

  const tagMat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x555555, roughness: 0.4 });
  const tagEdge = new T.MeshBasicMaterial({ color: 0x14171b, side: T.BackSide });
  const TAGS = 7;
  const TAG_SPAN = 15;
  const tagGeo = new T.ConeGeometry(0.09, 0.28, 18);
  const tags = [];
  for (let i = 0; i < TAGS; i++) {
    const tg = new T.Mesh(tagGeo, tagMat);
    tg.castShadow = true;
    const edge = new T.Mesh(tagGeo, tagEdge);
    edge.scale.set(1.35, 1.2, 1.35);
    tg.add(edge);
    lineGroup.add(tg);
    tags.push(tg);
  }

  const pack = (function () {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#a8a8a8';
    x.fillRect(0, 0, 64, 64);
    x.strokeStyle = '#ffffff';
    x.lineWidth = 5;
    for (let k = -64; k < 128; k += 16) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 64, 64); x.stroke(); }
    x.strokeStyle = '#dedede';
    x.lineWidth = 3;
    for (let k = -64; k < 128; k += 16) { x.beginPath(); x.moveTo(k + 64, 0); x.lineTo(k, 64); x.stroke(); }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(36, 3);
    t.anisotropy = 4;
    const pg = new T.CylinderGeometry(1, 1, PACK_LEN, 128, 1, true);
    pg.rotateZ(-Math.PI / 2);
    pg.translate(PACK_X, 0, 0);
    const m = new T.Mesh(pg, new T.MeshStandardMaterial({ map: t, color: 0x666e73, roughness: 0.75, side: T.DoubleSide }));
    m.receiveShadow = true;
    m.castShadow = true;
    P.spool.g.add(m);
    return m;
  })();

  const vOut = new T.Vector3();
  const yAxis = new T.Vector3(0, 1, 0);
  const va = new T.Vector3();
  const vb = new T.Vector3();
  const vd = new T.Vector3();

  function placeSeg(m, a, b, r) {
    vd.subVectors(b, a);
    const len = vd.length() || 1e-4;
    m.position.addVectors(a, b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(yAxis, vd.multiplyScalar(1 / len));
    m.scale.set(r, len, r);
  }

  const WRAP_OPTS = { rx: RX, sectionLength: SECTION, wrapMetres: 6, wrapStep: Math.PI / 16 };
  const wrapState = createWrapState();
  const wrapMesh = new T.InstancedMesh(segGeo, new T.MeshBasicMaterial(), 2048);
  const wrapSegment = new T.Object3D();
  const wrapColor = new T.Color();
  wrapMesh.count = 0;
  wrapMesh.frustumCulled = false;
  wrapMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  P.spool.g.add(wrapMesh);

  function updateWrapMesh(rp) {
    wrapMesh.scale.set(1, rp, rp);
    wrapMesh.rotation.x = -Math.acos(Math.min(1, rp / RY));
    if (!wrapState.wrapDirty) return;
    wrapState.wrapDirty = false;
    let count = 0;
    const { wraps, wrapTip } = wrapState;
    const start = Math.max(1, wraps.length - wrapMesh.instanceMatrix.count + 1);
    for (let k = start; k <= wraps.length && wrapTip; k++) {
      const a = wraps[k - 1];
      const b = k < wraps.length ? wraps[k] : wrapTip;
      if (b.breakBefore || b.m <= a.m + WRAP_EPSILON) continue;
      va.set(a.x, 1.014 * Math.cos(a.angle), 1.014 * Math.sin(a.angle));
      vb.set(b.x, 1.014 * Math.cos(b.angle), 1.014 * Math.sin(b.angle));
      placeSeg(wrapSegment, va, vb, 0.009);
      wrapSegment.updateMatrix();
      wrapMesh.setMatrixAt(count, wrapSegment.matrix);
      wrapMesh.setColorAt(count++, wrapColor.setHex(BRAID[sectionOf((a.m + b.m) / 2)]));
    }
    wrapMesh.count = count;
    wrapMesh.instanceMatrix.needsUpdate = true;
    if (wrapMesh.instanceColor) wrapMesh.instanceColor.needsUpdate = true;
  }

  const LP = [];
  for (let i = 0; i < 136; i++) LP.push(new T.Vector3());
  const GUIDE = new T.Vector3(GUIDE_X, GUIDE_Y, 0);
  const fishAttach = new T.Vector3();
  const pMid = new T.Vector3();
  const pSplit = new T.Vector3();

  function piece(k, a, b, m, radius = 0.035) {
    if (k >= pieces.length) return;
    const p = pieces[k];
    const c = BRAID[sectionOf(m)];
    p.visible = true;
    placeSeg(p, a, b, radius);
    p.material.color.setHex(c);
    p.material.emissive.setHex(c).multiplyScalar(0.22);
  }

  function drawLine(pts, count, freeLineStartIdx = -1) {
    let used = 0;
    const isFightDemo = state.demo && freeLineStartIdx >= 0;
    const rodRadius = isFightDemo ? Math.max(0.038, Math.min(0.11, cur.r * 0.00018)) : 0.035;
    const freeRadius = isFightDemo ? Math.max(0.042, Math.min(0.32, cur.r * 0.00055)) : 0.035;

    if (isFightDemo) {
      let accM = LINE.m;
      for (let k = 0; k < count - 1 && used < pieces.length; k++) {
        const a = pts[k];
        const b = pts[k + 1];
        const segUnits = a.distanceTo(b);
        const rSeg = k >= freeLineStartIdx ? freeRadius : rodRadius;
        const segM = segUnits / FIGHT_UNITS_PER_M;
        let remainA = a;
        let mCursor = accM;
        const mEnd = accM + segM;
        let nextBoundary = (Math.floor(mCursor / SECTION) + 1) * SECTION;
        while (nextBoundary < mEnd - 1e-4 && used + 1 < pieces.length) {
          const frac = (nextBoundary - mCursor) / Math.max(1e-6, mEnd - mCursor);
          pMid.copy(remainA).lerp(b, frac);
          piece(used++, remainA, pMid, mCursor, rSeg);
          pSplit.copy(pMid);
          remainA = pSplit;
          mCursor = nextBoundary + 0.001;
          nextBoundary += SECTION;
        }
        piece(used++, remainA, b, mCursor, rSeg);
        accM = mEnd;
      }
      for (; used < pieces.length; used++) pieces[used].visible = false;
      return;
    }

    const next = (Math.floor(LINE.m / SECTION) + 1) * SECTION;
    const edgeCm = (next - LINE.m) * 100;
    let acc = 0;
    for (let k = 0; k < count - 1; k++) {
      const a = pts[k];
      const b = pts[k + 1];
      const l = a.distanceTo(b);
      if (edgeCm > acc && edgeCm < acc + l) {
        pMid.copy(a).lerp(b, (edgeCm - acc) / l);
        piece(used++, a, pMid, LINE.m);
        piece(used++, pMid, b, next + 0.001);
      } else {
        piece(used++, a, b, acc >= edgeCm ? next + 0.001 : LINE.m);
      }
      acc += l;
    }
    for (; used < pieces.length; used++) pieces[used].visible = false;
  }

  /* --------------------------------------------------------------- cut-away */
  const cutPlane = new T.Plane(new T.Vector3(0, 0, 1), 1e4);
  const cutPlanes = [cutPlane];
  function cutZ() { return state.cut > 0.001 ? -6.5 * (1 - state.cut) : -1e4; }
  function clipped(id) {
    return id === 'pinion' || id === 'knobBearingA' || id === 'knobBearingB' || id === 'knobScrew' || !P[id] || !P[id].internal;
  }

  const clippedMats = new Set();
  scene.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (o.userData.part && !clipped(o.userData.part)) return;
    if (clippedMats.has(o.material)) return;
    clippedMats.add(o.material);
    o.material.clippingPlanes = cutPlanes;
    o.material.clipShadows = true;
  });

  // Attach underwater Drag Demo marine life to an un-pitched world-mirrored group so ocean, buoys,
  // and fish stay level in world space while the reel + Emeraldas AIR 83ML rod combo pitches cleanly!
  // Both are attached AFTER clipping-plane traversal so cutaway only slices the reel housing.
  const worldMirror = new T.Group();
  worldMirror.scale.z = -1;
  scene.add(worldMirror);
  const marine = createMarineLife(worldMirror);
  const rod = createEmeraldasRod(root, {
    style: reelMeta.rodStyle,
    originX: ROD_ORIGIN_X,
    originY: ROD_ORIGIN_Y,
    loadScaleKgf: isStella ? 13.5 : 2.85,
  });
  const rodTipTmp = new T.Vector3();
  const rodTipWorldTmp = new T.Vector3();
  const fishPosTmp = new T.Vector3();
  const fishLocalTmpA = new T.Vector3();
  const fishLocalTmpB = new T.Vector3();
  const danglingWorldTmp = new T.Vector3();
  const danglingLocalTmp = new T.Vector3();

  const ROD_PITCH = {
    deg: 0,
    vel: 0,
    targetDeg: ROD_PITCH_DEFAULT_DEG,
    pumping: false,
    keyUp: false,
    keyDown: false,
    btnUp: false,
    btnDown: false,
    retrieveMult: 1.0,
    lastHudDeg: -1,
    lastHudZone: '',
  };

  function applyRootPitch(deg) {
    const clamped = Math.max(ROD_PITCH_MIN_DEG, Math.min(ROD_PITCH_MAX_DEG, Number.isFinite(deg) ? deg : 0));
    const rad = clamped * (Math.PI / 180);
    const px = PITCH_PIVOT_X;
    const py = PITCH_PIVOT_Y;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    root.rotation.z = rad;
    root.position.set(px - (px * c - py * s), py - (px * s + py * c), 0);
    root.updateMatrixWorld(true);
  }

  function rootToWorldMirror(src, out) {
    const rad = root.rotation.z;
    if (rad === 0) return out.copy(src);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const dx = src.x - PITCH_PIVOT_X;
    const dy = src.y - PITCH_PIVOT_Y;
    return out.set(
      PITCH_PIVOT_X + dx * c - dy * s,
      PITCH_PIVOT_Y + dx * s + dy * c,
      src.z
    );
  }

  function worldMirrorToRoot(src, out) {
    const rad = root.rotation.z;
    if (rad === 0) return out.copy(src);
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const dx = src.x - PITCH_PIVOT_X;
    const dy = src.y - PITCH_PIVOT_Y;
    return out.set(
      PITCH_PIVOT_X + dx * c + dy * s,
      PITCH_PIVOT_Y - dx * s + dy * c,
      src.z
    );
  }

  function getWorldRodTip(out) {
    rod.getTipPoint(rodTipTmp);
    return rootToWorldMirror(rodTipTmp, out);
  }

  /* --------------------------------------------------------------- state */
  const state = {
    selected: null,
    hover: null,
    xray: false,
    spin: false,
    demoReeling: false,
    pins: !(window.matchMedia && window.matchMedia('(max-width: 760px)').matches),   // phones start with labels off
    explode: 0,
    angle: 0,
    speed: 0.5,
    cut: 0,
    bail: 0,
    bailTarget: 0,
    bailCaptured: true,
    strip: -1,
    slack: 0,
    demo: false,
    castRun: false,
    castPhase: 0,
    castElapsed: 0,
    castLength: 0,
    manualAngle: 0,
    camPreset: 'hero',
  };

  let cameraUserFree = false;
  let cameraUserPanned = false;
  let lastDisplayedBend = -1;
  let overlayDismissed = false;
  const CHALLENGE = createFightChallenge();

  function speciesReelLoad(sp) {
    if (sp === 'tuna120') return 7.8;
    if (sp === 'tuna80') return 5.8;
    if (sp === 'tuna40') return 4.0;
    if (sp === 'bass') return 1.15;
    if (sp === 'bigsquid') return 0.75;
    return 0.45;
  }

  function speciesSurgeAmp(sp) {
    if (sp === 'tuna120') return 1.45;
    if (sp === 'tuna80') return 1.25;
    if (sp === 'tuna40') return 1.05;
    if (sp === 'bass') return 1.0;
    if (sp === 'bigsquid') return 0.75;
    return 0.45;
  }

  const TUNA_CAST = {
    active: false,
    elapsed: 0,
    duration: 2.1,
    splashPlayed: false,
    strikePlayed: false,
    targetDistM: reelMeta.defaultHookDistM,
    paidM: 0,
  };

  const DRAG = {
    kg: reelMeta.defaultDragKg,
    fish: reelMeta.defaultSpecies,
    startDist: reelMeta.defaultHookDistM,
    fishDist: reelMeta.defaultHookDistM,
    run: false,
    t: 0,
    omega: 0,
    v: 0,
    pull: 0,
    out: 0,
    net: 0,
    retrieved: 0,
    peak: 0,
    hist: [],
    spool: 0,
    look: false,
    view: 'fight',
    verdict: null,
    status: 'Holding',
    hoverT: null,
    lastDraw: 0,
    entryFill: LINE.m,
    fillChoice: 'current',
  };

  const playground = createPlayground({ totalParts: ORDER.length });
  let toastTimer = 0;

  function showToast(badge) {
    if (!toastEl || !badge) return;
    const copy = i18n.badgeCopy(badge.id);
    toastEl.innerHTML =
      `<span class="toast-ico" aria-hidden="true">${esc(badge.icon)}</span>` +
      `<div class="toast-copy"><span class="toast-kicker">${esc(i18n.t('badgeUnlocked'))}</span>` +
      `<strong class="toast-title">${esc(copy.title || badge.title)}</strong>` +
      `<span class="toast-desc">${esc(copy.desc || badge.desc)}</span></div>`;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toastEl.hidden = true; }, 3800);
  }

  function unlockBadge(badgeId) {
    const unlocked = playground.unlock(badgeId);
    if (unlocked) {
      syncPlaygroundUI();
      showToast(unlocked);
    }
  }

  function syncPlaygroundUI() {
    const pg = playground.getState();
    const pct = Math.round((pg.discoveredCount / pg.totalParts) * 100);
    if (partsProgressEl) partsProgressEl.textContent = `${pg.discoveredCount} / ${pg.totalParts}`;
    if (partsBarEl) partsBarEl.style.width = `${pct}%`;
    if (badgesCountEl) badgesCountEl.textContent = `${pg.unlockedCount} / ${pg.totalBadges}`;
    if (catchCountEl) catchCountEl.textContent = String(pg.catches);
    if (popPartsTextEl) popPartsTextEl.textContent = i18n.t('partsDiscovered', { count: pg.discoveredCount, total: pg.totalParts });
    if (popPartsPctEl) popPartsPctEl.textContent = `${pct}%`;
    if (popPartsBarEl) popPartsBarEl.style.width = `${pct}%`;
    if (badgeGridEl) {
      pg.badges.forEach((b) => {
        const card = badgeGridEl.querySelector(`[data-badge="${b.id}"]`);
        if (card) {
          card.classList.toggle('is-unlocked', b.unlocked);
          card.setAttribute('data-unlocked', String(b.unlocked));
          const copy = i18n.badgeCopy(b.id);
          const h4 = card.querySelector('h3');
          const p = card.querySelector('p');
          if (h4) h4.textContent = copy.title;
          if (p) p.textContent = copy.desc;
        }
      });
    }
    const discoveredSet = new Set(pg.discovered);
    list.querySelectorAll('.part').forEach((btn) => {
      btn.classList.toggle('is-discovered', discoveredSet.has(btn.dataset.id));
    });
  }

  function syncStudioFloor() {
    if (!setStudioFloor) return;
    setStudioFloor(!state.demo && state.strip < 0 && state.cut < 0.05 && state.explode < 0.05);
  }

  function setDockActive(preset) {
    state.camPreset = preset;
    if (!dockEl) return;
    dockEl.querySelectorAll('[data-cam]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.cam === preset));
    });
  }

  function syncDockVisibility() {
    if (!dockEl) return;
    const fightBtn = dockEl.querySelector('[data-cam="fight"]');
    const rodBtn = dockEl.querySelector('[data-cam="rod"]');
    const fishBtn = dockEl.querySelector('[data-cam="fish"]');
    if (fightBtn) fightBtn.hidden = !state.demo;
    if (rodBtn) rodBtn.hidden = !state.demo;
    if (fishBtn) fishBtn.hidden = !state.demo;
  }

  function setCutAmount(val) {
    state.cut = Math.max(0, Math.min(1, val));
    if (cutInput) cutInput.value = String(Math.round(state.cut * 100));
    cutPlane.constant = -cutZ();
    syncStudioFloor();
    syncPins();
  }

  function setCamPreset(preset) {
    cameraUserFree = false;
    cameraUserPanned = false;
    if (preset === 'fight' || preset === 'rod' || preset === 'fish') {
      if (!state.demo) setDemo(true);
      setDragView(preset);
      return;
    }
    if (state.demo) setDemo(false);
    if (state.strip >= 0) setStrip(-1);
    if (preset === 'hero') {
      setCutAmount(0);
      select(null);
      goHome(pickables);
      setDockActive('hero');
    } else if (preset === 'spool') {
      setCutAmount(0);
      select(null);
      frameParts(P, ['spool', 'dragKnob'], 2.48, 1.36, 0.96);
      setDockActive('spool');
    } else if (preset === 'mq') {
      setCutAmount(0);
      select(null);
      frameParts(P, ['plate', 'guard'], 3.08, 1.44, 0.92);
      setDockActive('mq');
    } else if (preset === 'cutaway') {
      select(null);
      setCutAmount(1);
      frameParts(P, ['pinion', 'gear', 'oscGear', 'slider', 'spool'], 2.65, 1.38, 1.14);
      setDockActive('cutaway');
    }
  }

  if (langBtn) langBtn.addEventListener('click', () => applyLanguage(i18n.getLang() === 'fr' ? 'en' : 'fr', true));
  if (themeBtn) themeBtn.addEventListener('click', () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true));
  if (badgesBtn && badgesPop) {
    const togglePop = (open) => {
      badgesPop.hidden = !open;
      badgesBtn.setAttribute('aria-expanded', String(open));
    };
    badgesBtn.addEventListener('click', () => togglePop(badgesPop.hidden));
    if (badgesClose) badgesClose.addEventListener('click', () => togglePop(false));
    document.addEventListener('click', (e) => {
      if (!badgesPop.hidden && !badgesPop.contains(e.target) && !badgesBtn.contains(e.target)) {
        togglePop(false);
      }
    });
  }
  if (badgesReset) {
    badgesReset.addEventListener('click', () => {
      playground.reset();
      syncPlaygroundUI();
    });
  }
  if (dockEl) {
    dockEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cam]');
      if (b) setCamPreset(b.dataset.cam);
    });
  }

  const audio = createAudioEngine({
    dragTeeth: DRAG_TEETH,
    onToggle(on) {
      document.getElementById('btn-sound').setAttribute('aria-pressed', String(on));
      const b = detail.querySelector('[data-dg="sound"]');
      if (b) b.setAttribute('aria-pressed', String(on));
    },
  });
  const {
    SND,
    soundCtx,
    makeSounds,
    bailSound,
    dragSound,
    stopDrag,
    setSound,
    soundIdle,
    dragMix,
    playWarningTick,
    playEscapeSound,
    playVictorySound,
    playSurgeSplash,
    playTelegraphCue,
    playPumpCue,
  } = audio;

  const GAME_FEEL = createGameFeelState();

  function syncPumpCallout() {
    if (!pumpCalloutEl) return;
    if (!state.demo || CHALLENGE.outcome || GAME_FEEL.pumpCalloutTimer <= 0) {
      pumpCalloutEl.hidden = true;
      return;
    }
    const text = GAME_FEEL.pumpCalloutCount > 1
      ? i18n.t('pumpCalloutCombo', { count: GAME_FEEL.pumpCalloutCount })
      : i18n.t('pumpCalloutSingle');
    if (pumpCalloutEl.textContent !== text) pumpCalloutEl.textContent = text;
    pumpCalloutEl.hidden = false;
  }
  document.getElementById('btn-sound').setAttribute('aria-pressed', String(SND.on));
  document.getElementById('btn-sound').addEventListener('click', () => setSound(!SND.on));

  function applyDrag() {
    const c = Math.max(0, Math.min(1, DRAG.kg / reelMeta.maxDragKg));
    ORDER.forEach((id) => { P[id].dragShift = (DRAG_SHIFT[id] || 0) * c; });
    ['felt1', 'felt2', 'felt3'].forEach((id) => { P[id].meshes[0].scale.x = 1 - 0.3 * c; });
    P.dragKnob.g.rotation.x = (-((DRAG.kg - reelMeta.minDragKg) / reelMeta.maxDragKg)) * 3 * Math.PI * 2;
  }

  function turnSpool() {
    P.spool.g.rotation.x = DRAG.spool;
    P.wEar.g.rotation.x = DRAG.spool;
  }

  function isAssembled() {
    for (let k = 0; k < ORDER.length; k++) if (P[ORDER[k]].out > 0.01) return false;
    return true;
  }

  /* ------------------------------------------------------------ interaction */
  const raycaster = new T.Raycaster();
  const ndc = new T.Vector2();
  const v3 = new T.Vector3();

  function visibleHit(h) {
    const id = h.object.userData.part;
    const p = P[id];
    if (!p.g.visible) return false;
    if (state.xray && p.shell) return false;
    if (clipped(id) && h.point.z < cutZ()) return false;
    return true;
  }

  function pickAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    for (let i = 0; i < hits.length; i++) if (visibleHit(hits[i])) return hits[i];
    return null;
  }

  function paint() {
    ORDER.forEach((id) => {
      const p = P[id];
      const hex = id === state.selected ? 0x0a4a48 : (id === state.hover ? 0x052a29 : 0x000000);
      const ghost = state.xray && p.shell;
      p.materials.forEach((mat) => {
        if (mat.emissive) mat.emissive.setHex(hex);
        mat.transparent = ghost;
        mat.opacity = ghost ? 0.13 : 1;
        mat.depthWrite = !ghost;
      });
      p.meshes.forEach((m) => {
        m.castShadow = !ghost;
        m.renderOrder = ghost ? 2 : 0;
      });
    });
  }

  function setXray(on) {
    state.xray = on;
    document.getElementById('btn-xray').setAttribute('aria-pressed', String(on));
    paint();
    syncPins();
  }

  function setSpin(on) {
    if (on) cancelStep();
    state.spin = on;
    document.getElementById('btn-spin').setAttribute('aria-pressed', String(on));
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function stripCard() {
    const k = state.strip;
    const n = STRIP_STEPS.length;
    let html;
    if (k === 0) {
      html = `<p class="kicker">${esc(i18n.t('stripKicker'))}</p><h2>${esc(i18n.t('stripIntroTitle'))}</h2>` +
        `<p class="lead">${esc(i18n.t(isStella ? 'stripIntroLeadStella' : 'stripIntroLead'))}</p>` +
        (isStella
          ? `<p>${esc(i18n.t('stripDiagramStella'))} <a href="${STELLA_SCHEMATIC_URL}" target="_blank" rel="noopener noreferrer">${esc(i18n.t('stripDiagramStellaLink'))}</a>.</p>`
          : `<p>${esc(i18n.t('stripDiagramPre'))}<a href="https://www.sl-planets.co.jp/download/00061323.pdf" target="_blank" rel="noopener noreferrer">${esc(i18n.t('stripDiagramLink'))}</a>${esc(i18n.t('stripDiagramPost'))}</p>`);
    } else {
      const st = STRIP_STEPS[k - 1];
      const stCopy = i18n.stripStepCopy(k - 1, st, activeReelId);
      html = `<p class="kicker">${esc(i18n.t('stripStepKicker', { step: k, total: n }))}</p><h2>${esc(stCopy.t)}</h2><p class="lead">${esc(stCopy.d)}</p>` +
        '<ul class="removed">' + st.p.map((id) => {
          const pc = i18n.partCopy(id, INFO[id], activeReelId);
          return `<li><button type="button" class="chip" data-id="${id}"><span class="n">${ORDER.indexOf(id) + 1}</span>${esc(pc.name)}</button></li>`;
        }).join('') + '</ul>';
    }
    html += '<div class="stepnav">' +
      `<button class="btn" type="button" data-step="-1"${k === 0 ? ' disabled' : ''}>${esc(i18n.t('stripBack'))}</button>` +
      `<button class="btn" type="button" data-step="1"${k === n ? ' disabled' : ''} aria-pressed="true">${esc(k === 0 ? i18n.t('stripStart') : i18n.t('stripNext'))}</button>` +
      `<button class="btn" type="button" data-step="exit">${esc(k === n ? i18n.t('stripReassemble') : i18n.t('stripExit'))}</button></div>`;
    if (state.selected) {
      const pc = i18n.partCopy(state.selected, INFO[state.selected], activeReelId);
      html += `<p class="sel"><b>${esc(pc.name)}.</b> ${esc(pc.text)}</p>`;
    }
    return html;
  }

  function dragCard() {
    const reeling = state.demo && state.demoReeling;
    const goLabel = TUNA_CAST.active
      ? i18n.t('dragCastingNow')
      : CHALLENGE.active && !CHALLENGE.outcome
        ? i18n.t('dragNextSurge')
        : i18n.t(isStella ? 'dragCastPopper' : 'dragStartFight');
    const fillOptions = [
      ['current', i18n.t('dragFillCurrent', { m: DRAG.entryFill.toFixed(1) })],
      ...reelMeta.fillPresets.map((m) => [m, `${m} m`]),
    ];
    let html = `<p class="kicker">${esc(i18n.t(isStella ? 'dragKickerTuna' : 'dragKicker'))}</p><h2>${esc(i18n.t(isStella ? 'dragTitleTuna' : 'dragTitle'))}</h2>` +
      `<p class="lead">${esc(i18n.t(isStella ? 'dragLeadTuna' : 'dragLead'))}</p>` +
      `<div class="dg-set"><label for="drag-kg">${esc(i18n.t('dragLabel'))}</label><input id="drag-kg" type="range" min="${reelMeta.minDragKg}" max="${reelMeta.maxDragKg}" step="${reelMeta.dragStepKg}" value="${DRAG.kg}" aria-describedby="dg-fill-hint"><output id="drag-out" for="drag-kg"></output></div>` +
      `<p class="dg-hint" id="dg-fill-hint">${esc(i18n.t('dragFillHint'))}</p>` +
      `<div class="dg-dist"><label for="drag-dist">${esc(i18n.t(isStella ? 'dragCastDistance' : 'dragHookedDistance'))}</label><input id="drag-dist" type="range" min="${reelMeta.minHookDistM}" max="${reelMeta.maxHookDistM}" step="1" value="${DRAG.startDist}"><output id="drag-dist-out" for="drag-dist">${DRAG.startDist} m</output></div>` +
      `<label class="dg-fill">${esc(i18n.t('dragStartingFill'))}<select id="dg-fill">` + fillOptions
        .map((fill) => `<option value="${fill[0]}"${DRAG.fillChoice === fill[0] ? ' selected' : ''}>${esc(fill[1])}</option>`).join('') +
      '</select></label>' +
      `<div class="dg-fish" role="group" aria-label="${esc(i18n.t('dragFishGroupAria'))}">` + Object.keys(FISH).map((k) =>
        `<button type="button" class="btn" data-fish="${k}" aria-pressed="${k === DRAG.fish}">${esc(i18n.fishName(k))}</button>`
      ).join('') + '</div>' +
      `<div class="dg-actions"><button type="button" class="btn" data-dg="go" style="grid-column:1/-1"${TUNA_CAST.active ? ' disabled' : ''}>${esc(goLabel)}</button>` +
      `<button type="button" class="btn dg-reel-hold${reeling ? ' is-reeling' : ''}" data-dg="reel-hold" aria-pressed="${reeling}" title="${esc(i18n.t('dragHoldToReelHint'))}">${esc(reeling ? i18n.t('dragReeling') : i18n.t('dragHoldToReel'))}</button>` +
      `<button type="button" class="btn dg-pump-hold${ROD_PITCH.pumping ? ' is-pumping' : ''}" data-dg="pump-hold" aria-pressed="${ROD_PITCH.pumping}" title="${esc(i18n.t('rodPumpHint'))}">${esc(ROD_PITCH.pumping ? i18n.t('rodPumping') : i18n.t('rodPumpHold'))}</button>` +
      `<button type="button" class="btn" data-dg="sound" aria-pressed="${SND.on}">${esc(i18n.t('btnSound'))}</button>` +
      `<button type="button" class="btn" data-dg="look" aria-pressed="${DRAG.look}">${esc(i18n.t('dragLookInside'))}</button></div>` +
      `<p class="dg-hint">${esc(i18n.t('rodPitchHint'))}</p>` +
      `<div class="dg-views" role="group" aria-label="${esc(i18n.t('dragCameraGroupAria'))}">` +
      `<button type="button" class="btn" data-dg-view="fight" aria-pressed="${DRAG.view === 'fight'}">${esc(i18n.t('dragViewFight'))}</button>` +
      `<button type="button" class="btn" data-dg-view="rod" aria-pressed="${DRAG.view === 'rod'}">${esc(i18n.t('dragViewRod'))}</button>` +
      `<button type="button" class="btn" data-dg-view="fish" aria-pressed="${DRAG.view === 'fish'}">${esc(i18n.t('dragViewFish'))}</button>` +
      `<button type="button" class="btn" data-dg-view="reel" aria-pressed="${DRAG.view === 'reel'}">${esc(i18n.t('dragViewReel'))}</button>` +
      `<button type="button" class="btn" data-dg-view="inside" aria-pressed="${DRAG.view === 'inside'}">${esc(i18n.t('dragViewInside'))}</button></div>` +
      `<p class="dg-hint">${esc(i18n.t('dragZoomHint'))}</p>` +
      '<div class="dg-meter" id="dg-meter" data-level="calm">' +
      `<div class="dg-meter-head"><span class="dg-meter-label" id="dg-meter-label">${esc(i18n.t('tensionReady'))}</span><span class="dg-meter-pct" id="dg-meter-pct">0%</span></div>` +
      '<div class="dg-meter-track"><div class="dg-meter-bar" id="dg-meter-bar" data-level="calm" style="width:0%"></div></div></div>' +
      '<div class="dg-stress" id="dg-stress" data-level="safe">' +
      `<div class="dg-stress-head"><span class="dg-stress-label" id="dg-stress-label">${esc(i18n.t('dragStressLabel'))}</span><span class="dg-stress-val" id="dg-stress-val">${esc(i18n.t('dragStressSafe'))} · 0%</span></div>` +
      '<div class="dg-stress-track"><div class="dg-stress-bar" id="dg-stress-bar" style="width:0%"></div></div></div>' +
      (isStella
        ? '<div class="dg-tuna-telemetry" id="dg-tuna-telemetry" data-mode="ready">' +
          `<div><span>${esc(i18n.t('tunaPhaseLabel'))}</span><b id="dg-tuna-phase">${esc(i18n.t('tunaPhaseReady'))}</b></div>` +
          `<div><span>${esc(i18n.t('tunaDepthLabel'))}</span><b id="dg-tuna-depth">2.5 m</b></div>` +
          `<div><span>${esc(i18n.t('tunaStaminaLabel'))}</span><b id="dg-tuna-stamina">100%</b></div>` +
          '</div>'
        : '') +
      '<div class="dg-verdict" id="dg-verdict" hidden></div>' +
      `<div class="dg-read four"><div><span id="dg-pull-l">${esc(i18n.t('dragPullLabel'))}</span><b id="dg-pull">–</b></div>` +
      `<div><span>${esc(i18n.t('dragSpoolLabel'))}</span><b id="dg-status" class="st">${esc(i18n.dragStatusLabel(DRAG.status))}</b></div>` +
      `<div><span>${esc(i18n.t('dragFishDistance'))}</span><b id="dg-dist-val">${DRAG.fishDist.toFixed(1)} m</b></div>` +
      `<div><span>${esc(i18n.t('dragRodBend'))}</span><b id="dg-bend">${Math.round(rod.getBendAngleDeg())}°</b></div></div>` +
      '<p class="dg-hint" id="dg-gross" hidden></p>' +
      `<figure class="dg-chart"><canvas id="dg-canvas" role="img" aria-label="${esc(i18n.t('chartAriaIdle'))}"></canvas><div class="dg-tip" id="dg-tip" hidden></div>` +
      `<figcaption class="dg-legend"><span><i class="k-pull"></i>${esc(i18n.t('chartLegendPull'))}</span><span><i class="k-drag"></i>${esc(i18n.t('chartLegendDrag'))}</span><span><i class="k-slip"></i>${esc(i18n.t('chartLegendSlip'))}</span></figcaption></figure>` +
      `<p class="dg-note">${esc(i18n.t('dragNote'))}</p>` +
      `<div class="stepnav two"><button class="btn" type="button" data-dg="reset">${esc(i18n.t('dragResetFill'))}</button><button class="btn" type="button" data-dg="exit">${esc(i18n.t('dragExit'))}</button></div>`;
    if (state.selected) {
      const pc = i18n.partCopy(state.selected, INFO[state.selected], activeReelId);
      html += `<p class="sel"><b>${esc(pc.name)}.</b> ${esc(pc.text)}</p>`;
    }
    return html;
  }

  function drawDragChart() {
    renderDragChart({
      canvas: document.getElementById('dg-canvas'),
      tip: document.getElementById('dg-tip'),
      drag: DRAG,
      fish: FISH[DRAG.fish],
      fullRadius: LINE.rFull,
      currentRadius: packRadius(),
      i18n,
    });
  }

  function renderDetail() {
    const id = state.selected;
    if (state.demo) {
      detail.innerHTML = dragCard();
      updateDragReadouts();
      drawDragChart();
    } else if (state.strip >= 0) {
      detail.innerHTML = stripCard();
    } else if (!id) {
      detail.innerHTML = `<p class="kicker">${esc(i18n.t('exploreKicker'))}</p><h2>${esc(i18n.t('exploreTitle'))}</h2>` +
        `<p class="lead">${esc(i18n.t(isStella ? 'exploreLeadStella' : 'exploreLead', { count: ORDER.length }))}</p>` +
        `<p>${esc(i18n.t(isStella ? 'exploreControlsStella' : 'exploreControls'))}</p>` +
        `<p>${esc(i18n.t(isStella ? 'exploreHintStella' : 'exploreHint'))}</p>`;
    } else {
      const d = INFO[id];
      const pc = i18n.partCopy(id, d, activeReelId);
      detail.innerHTML = `<p class="kicker">${esc(i18n.t('partNumber', { num: ORDER.indexOf(id) + 1, group: i18n.groupLabel(d.group) }))}</p><h2>${esc(pc.name)}</h2><p class="lead">${esc(pc.text)}</p>` +
        '<dl class="facts">' + pc.facts.map((f) => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join('') + '</dl>';
    }
    detail.scrollTop = 0;
    list.querySelectorAll('.part').forEach((b) => {
      const on = b.dataset.id === id;
      b.setAttribute('aria-current', String(on));
      if (on && b.scrollIntoView && window.innerWidth <= 760) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
  }

  function select(id) {
    state.selected = id;
    if (id) {
      playground.discoverPart(id);
      if (INFO[id].internal) {
        if (!state.xray && P[id].out < 0.35 && state.cut < 0.6) setXray(true);
        unlockBadge('xray-scout');
      }
      if (INFO[id].group === 'rotor' || INFO[id].group === 'handle') setSpin(false);
      flyTo(P, INFO, id);
      syncPlaygroundUI();
    }
    paint();
    renderDetail();
    syncPins();
    resizeSoon();
  }

  // Parts list and pins
  const pinEls = {};
  (function buildLists() {
    let html = '';
    let lastGroup = null;
    ORDER.forEach((id, i) => {
      if (INFO[id].group !== lastGroup) {
        lastGroup = INFO[id].group;
        html += `<li class="group" data-group="${lastGroup}">${esc(i18n.groupLabel(lastGroup))}</li>`;
      }
      const pc = i18n.partCopy(id, INFO[id], activeReelId);
      html += `<li><button class="part" type="button" data-id="${id}" aria-current="false"><span class="n">${i + 1}</span><span class="name">${esc(pc.name)}</span></button></li>`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pin';
      b.textContent = String(i + 1);
      b.dataset.id = id;
      b.setAttribute('aria-label', pc.name);
      b.title = pc.name;
      b.tabIndex = -1;
      pinsEl.appendChild(b);
      pinEls[id] = b;
    });
    list.innerHTML = html;
  })();

  function refreshPartListCopy() {
    list.querySelectorAll('li.group[data-group]').forEach((li) => {
      li.textContent = i18n.groupLabel(li.dataset.group);
    });
    ORDER.forEach((id) => {
      const pc = i18n.partCopy(id, INFO[id], activeReelId);
      const nameEl = list.querySelector(`.part[data-id="${id}"] .name`);
      if (nameEl) nameEl.textContent = pc.name;
      if (pinEls[id]) {
        pinEls[id].setAttribute('aria-label', pc.name);
        pinEls[id].title = pc.name;
      }
    });
  }

  function applyReelHeader() {
    document.title = i18n.t(isStella ? 'pageTitleStella' : 'pageTitle');
    if (heroBrandEl) heroBrandEl.textContent = i18n.t(isStella ? 'eyebrowBrandStella' : 'eyebrowBrand');
    if (heroTechEl) heroTechEl.textContent = i18n.t(isStella ? 'eyebrowTechStella' : 'eyebrowTech');
    if (heroWordEl) heroWordEl.textContent = isStella ? 'Stella SW' : 'Emeraldas';
    if (heroAccentEl) heroAccentEl.textContent = isStella ? '14000XG' : 'Air';
    if (heroSubtitleEl) heroSubtitleEl.textContent = i18n.t(isStella ? 'heroSubtitleStella' : 'heroSubtitle');
    if (specWeightEl) specWeightEl.textContent = reelMeta.specs.weight;
    if (specRatioEl) specRatioEl.textContent = reelMeta.specs.gearRatio;
    if (specRetrieveEl) specRetrieveEl.textContent = reelMeta.specs.retrieve;
    if (specDragEl) specDragEl.textContent = reelMeta.specs.maxDrag;
    if (specBearingsEl) specBearingsEl.textContent = reelMeta.specs.bearings;
    if (disclaimerNoteEl) disclaimerNoteEl.textContent = i18n.t(isStella ? 'disclaimerNoteStella' : 'disclaimerNote');
    const mqLabel = dockEl && dockEl.querySelector('[data-cam="mq"] .dock-label');
    if (mqLabel) mqLabel.textContent = i18n.t(isStella ? 'dockHagane' : 'dockMq');
    const dragBtn = document.getElementById('btn-drag');
    if (dragBtn) dragBtn.textContent = i18n.t(isStella ? 'btnDragTuna' : 'btnDrag');
  }

  function openReelSelector(allowClose = true) {
    if (!reelSelectorEl) return;
    reelSelectorEl.hidden = false;
    if (rsCloseBtn) rsCloseBtn.hidden = !allowClose;
    reelSelectorEl.querySelectorAll('[data-reel-card]').forEach((card) => {
      card.classList.toggle('is-active-reel', allowClose && card.dataset.reelCard === activeReelId);
    });
  }

  function closeReelSelector() {
    if (!reelSelectorEl) return;
    reelSelectorEl.hidden = true;
  }

  function chooseReel(targetReelId, mode = 'explore') {
    const cleanId = isValidReelId(targetReelId) ? resolveReelId(targetReelId) : DEFAULT_REEL_ID;
    const wantDemo = mode === 'demo';
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('reel', cleanId);
    if (wantDemo) nextUrl.searchParams.set('demo', '1');
    else nextUrl.searchParams.delete('demo');

    if (cleanId === activeReelId) {
      try { window.history.replaceState(null, '', nextUrl.toString()); } catch (err) {}
      closeReelSelector();
      if (wantDemo) {
        if (!state.demo) setDemo(true);
      } else if (state.demo) {
        setDemo(false);
        goHome(pickables);
      }
      return;
    }
    window.location.assign(nextUrl.toString());
  }

  if (reelsBtn) reelsBtn.addEventListener('click', () => openReelSelector(true));
  if (rsCloseBtn) rsCloseBtn.addEventListener('click', () => closeReelSelector());
  if (rsLangBtn) rsLangBtn.addEventListener('click', () => applyLanguage(i18n.getLang() === 'fr' ? 'en' : 'fr', true));
  if (reelSelectorEl) {
    reelSelectorEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-reel]');
      if (btn) {
        chooseReel(btn.dataset.selectReel, btn.dataset.mode || 'explore');
        return;
      }
      if (e.target === reelSelectorEl && rsCloseBtn && !rsCloseBtn.hidden) {
        closeReelSelector();
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !reelSelectorEl.hidden && rsCloseBtn && !rsCloseBtn.hidden) {
        e.preventDefault();
        closeReelSelector();
      }
    });
  }

  function applyLanguage(nextLang, persist = false) {
    const lang = i18n.setLang(nextLang);
    document.documentElement.lang = lang;
    if (persist) {
      try { localStorage.setItem(LANG_STORAGE_KEY, lang); } catch (e) {}
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = i18n.t(el.dataset.i18n);
    });
    applyReelHeader();

    [langBtn, rsLangBtn].forEach((btn) => {
      if (!btn) return;
      btn.title = i18n.t('langSwitchTitle');
      btn.setAttribute('aria-label', i18n.t('langSwitchAria'));
      btn.querySelectorAll('[data-lang-opt]').forEach((opt) => {
        opt.classList.toggle('is-active', opt.dataset.langOpt === lang);
      });
    });
    if (reelsBtn) reelsBtn.title = i18n.t('btnReelsTitle');
    if (rsCloseBtn) rsCloseBtn.setAttribute('aria-label', i18n.t('selectorCloseAria'));

    canvas.setAttribute('aria-label', i18n.t('canvasAria'));
    const specsEl = document.querySelector('.specs');
    if (specsEl) specsEl.setAttribute('aria-label', i18n.t('specsAria'));
    const topbarEl = document.querySelector('.topbar');
    if (topbarEl) topbarEl.setAttribute('aria-label', i18n.t('topbarAria'));
    if (badgesBtn) badgesBtn.title = i18n.t('btnBadgesTitle');
    if (badgesCountEl) badgesCountEl.setAttribute('aria-label', i18n.t('badgesCountAria'));
    if (themeBtn) themeBtn.title = i18n.t('btnThemeTitle');
    if (themeLabel) themeLabel.textContent = currentTheme === 'dark' ? i18n.t('themeDark') : i18n.t('themeLight');
    if (badgesPop) badgesPop.setAttribute('aria-label', i18n.t('fieldLogAria'));
    const catchChip = document.querySelector('.catch-chip');
    if (catchChip) catchChip.title = i18n.t('catchChipTitle');
    if (badgesClose) badgesClose.setAttribute('aria-label', i18n.t('closeFieldLogAria'));
    if (badgeGridEl) badgeGridEl.setAttribute('aria-label', i18n.t('badgesGridAria'));
    const kbdSheet = document.querySelector('.kbd-sheet');
    if (kbdSheet) kbdSheet.setAttribute('aria-label', i18n.t('kbdSheetAria'));
    if (dockEl) dockEl.setAttribute('aria-label', i18n.t('dockAria'));
    const panelEl = document.getElementById('panel');
    if (panelEl) panelEl.setAttribute('aria-label', i18n.t('panelAria'));
    const motionEl = document.querySelector('.motion-readout');
    if (motionEl) motionEl.setAttribute('aria-label', i18n.t('motionReadoutAria'));

    const bailBtn = document.getElementById('btn-bail');
    if (bailBtn) bailBtn.textContent = state.bailTarget ? i18n.t('btnBailClose') : i18n.t('btnBailOpen');
    if (castButton) castButton.textContent = state.castRun ? i18n.t('btnCastStop') : i18n.t('btnCast');
    if (speedOut) speedOut.textContent = i18n.t('speedOutput', { speed: state.speed.toFixed(2) });

    refreshPartListCopy();
    syncPlaygroundUI();
    pack.userData.sec = -1;
    renderDetail();
    renderFightOverlay();
    syncFightHudAndDanger();
    syncRodPitchHud(true);
    syncPumpButtons();
    if (rodPitchHudEl) rodPitchHudEl.setAttribute('aria-label', i18n.t('rodPitchHudAria'));
    if (rpTrackEl) rpTrackEl.setAttribute('aria-label', i18n.t('rodPitchTrackAria'));
    if (rpUpBtn) { rpUpBtn.setAttribute('aria-label', i18n.t('rodRaiseAria')); rpUpBtn.title = i18n.t('rodRaiseTitle'); }
    if (rpDownBtn) { rpDownBtn.setAttribute('aria-label', i18n.t('rodLowerAria')); rpDownBtn.title = i18n.t('rodLowerTitle'); }
    updateLine();
    resizeSoon();
  }

  list.addEventListener('click', (e) => { const b = e.target.closest('.part'); if (b) select(b.dataset.id); });
  detail.addEventListener('click', (e) => {
    const c = e.target.closest('.chip');
    if (c) { select(c.dataset.id); return; }
    const b = e.target.closest('[data-step]');
    if (!b) return;
    const v = b.dataset.step;
    if (v === 'exit') setStrip(-1);
    else setStrip(Math.max(0, Math.min(STRIP_STEPS.length, state.strip + Number(v))));
  });
  pinsEl.addEventListener('click', (e) => { const b = e.target.closest('.pin'); if (b) select(b.dataset.id); });

  let occIndex = 0;
  let occPending = ORDER.length;
  let lastPinSig = '';
  const occRay = new T.Raycaster();

  function invalidatePins() {
    lastPinSig = '';
    occPending = ORDER.length;
  }

  function syncPins() {
    const hideWideFightPins = state.demo && (DRAG.view === 'fight' || DRAG.view === 'rod' || DRAG.view === 'fish');
    ORDER.forEach((id) => {
      const p = P[id];
      pinEls[id].hidden = hideWideFightPins || !state.pins || !p.g.visible || (p.internal && !state.xray && p.out < 0.35 && state.cut < 0.6);
      pinEls[id].classList.toggle('is-selected', id === state.selected);
    });
    invalidatePins();
  }

  function pinSignature(moving) {
    return `${cur.r.toFixed(4)}|${cur.theta.toFixed(4)}|${cur.phi.toFixed(4)}|${cur.target.x.toFixed(4)}|${cur.target.y.toFixed(4)}|${cur.target.z.toFixed(4)}|${view.w}x${view.h}|${state.angle.toFixed(4)}|${state.explode.toFixed(4)}|${state.cut.toFixed(4)}|${state.bail.toFixed(4)}|${state.xray ? 1 : 0}|${state.strip}|${state.demo ? 1 : 0}|${DRAG.spool.toFixed(4)}|${DRAG.kg.toFixed(2)}|${moving ? 1 : 0}`;
  }

  function occlude(id) {
    const el = pinEls[id];
    if (el.hidden) return;
    P[id].anchor.getWorldPosition(v3);
    if (clipped(id) && v3.z < cutZ() + 0.05) { el.classList.add('is-occluded'); return; }
    const dist = v3.distanceTo(camera.position);
    occRay.set(camera.position, v3.sub(camera.position).normalize());
    const hits = occRay.intersectObjects(pickables, false);
    let hidden = false;
    for (let i = 0; i < hits.length; i++) {
      if (!visibleHit(hits[i])) continue;
      hidden = hits[i].distance < dist - 0.12 && hits[i].object.userData.part !== id;
      break;
    }
    el.classList.toggle('is-occluded', hidden);
  }

  function updatePins(moving) {
    if (!state.pins) return;
    const sig = pinSignature(moving);
    if (sig !== lastPinSig) {
      lastPinSig = sig;
      occPending = ORDER.length;
      ORDER.forEach((id) => {
        const el = pinEls[id];
        if (el.hidden) return;
        P[id].anchor.getWorldPosition(v3);
        v3.project(camera);
        if (v3.z > 1 || v3.z < -1) { el.style.transform = 'translate(-999px,-999px)'; return; }
        el.style.transform = `translate(${((v3.x * 0.5 + 0.5) * view.w).toFixed(1)}px,${((-v3.y * 0.5 + 0.5) * view.h).toFixed(1)}px)`;
      });
    }
    if (occPending > 0) {
      const budget = Math.min(6, occPending);
      for (let n = 0; n < budget; n++) occlude(ORDER[occIndex++ % ORDER.length]);
      occPending -= budget;
    }
  }

  // Pointer orbit / pan / pinch, click to select, drag handle to crank
  const pointers = new Map();
  let drag = null;
  const CRANK_PARTS = { handle: 1, knob: 1, knobCap: 1 };
  let crank = null;
  const hub = new T.Vector3();
  const probe = new T.Vector3();

  function screenOf(v) {
    v.project(camera);
    return [(v.x * 0.5 + 0.5) * view.w, (-v.y * 0.5 + 0.5) * view.h];
  }

  function crankStart(e) {
    const r = canvas.getBoundingClientRect();
    handleSpin.getWorldPosition(hub);
    const c = screenOf(hub.clone());
    const p0 = screenOf(handleSpin.localToWorld(probe.set(0, -ARM, KB + 1.9)).clone());
    handleSpin.rotation.z -= 0.05; handleSpin.updateMatrixWorld(true);
    const p1 = screenOf(handleSpin.localToWorld(probe.set(0, -ARM, KB + 1.9)).clone());
    handleSpin.rotation.z += 0.05; handleSpin.updateMatrixWorld(true);
    const d = Math.atan2(p1[1] - c[1], p1[0] - c[0]) - Math.atan2(p0[1] - c[1], p0[0] - c[0]);
    crank = {
      cx: c[0] + r.left,
      cy: c[1] + r.top,
      sign: Math.sin(d) >= 0 ? 1 : -1,
      last: Math.atan2(e.clientY - (c[1] + r.top), e.clientX - (c[0] + r.left)),
    };
  }

  function crankMove(e) {
    const a = Math.atan2(e.clientY - crank.cy, e.clientX - crank.cx);
    let d = a - crank.last;
    if (d > Math.PI) d -= Math.PI * 2;
    else if (d < -Math.PI) d += Math.PI * 2;
    crank.last = a;
    d *= crank.sign;
    if (d < 0) {
      crank.back = (crank.back || 0) - d;
      if (crank.back > 0.2) showTip(i18n.t('tipAntiReverse'), e.clientX, e.clientY);
      return;
    }
    crank.back = 0;
    state.manualAngle += d;
  }

  function showTip(text, x, y) {
    const r = app.getBoundingClientRect();
    tip.textContent = text;
    tip.hidden = false;
    tip.style.transform = `translate(${x - r.left + 14}px,${y - r.top + 16}px)`;
  }

  function applyLineMotion(retrieveM, payoutM, dt) {
    const before = LINE.m;
    const inv = stepLineInventory(before, LINE.cap, retrieveM, payoutM);
    LINE.m = inv.nextM;
    const radiusM = (packRadius(before) + packRadius()) / 200;
    const angle = rotorSpin.rotation.x - DRAG.spool - (state.bailCaptured ? inv.paid / radiusM : 0);
    if (inv.gain) {
      recordWrapPoints(wrapState, before, LINE.m, LINE.relativeAngle, angle, LINE.oscX, osc.position.x, WRAP_OPTS);
      LINE.phase += (inv.gain * 100 * 0.12) / (TAG_SPAN / TAGS);
      if (state.bailCaptured) moveRoller(inv.gain);
    }
    LINE.relativeAngle = angle;
    LINE.oscX = osc.position.x;
    LINE.velocity = inv.gain / dt;
    return { retrieved: inv.retrieved, paid: inv.paid, gain: inv.gain };
  }

  function resetLine(metres) {
    stopCast();
    cancelStep();
    state.manualAngle = 0;
    cancelDragRun();
    LINE.m = Math.max(0, Math.min(LINE.cap, metres));
    LINE.phase = 0;
    LINE.velocity = 0;
    LINE.relativeAngle = rotorSpin.rotation.x - DRAG.spool;
    LINE.oscX = osc.position.x;
    clearWrapState(wrapState);
  }

  function advance(da, dt) {
    dt = dt || 1 / 60;
    let retrieveM = 0;
    if (da > 0 && isAssembled()) {
      const before = rotorSpin.rotation.x;
      state.angle += da;
      if (state.angle >= Math.PI * 2 - 1e-4) unlockBadge('smooth-wind');
      pose();
      if (shouldTripBail(before, rotorSpin.rotation.x, state.bailTarget)) setBail(false);
      if (state.bailCaptured) retrieveM = (da * GEAR_RATIO * packRadius()) / 100;
    }
    if (DRAG.run && state.bailCaptured) return dragStep(dt, retrieveM);
    if (state.demo && state.bailCaptured && retrieveM > 0) {
      if (CHALLENGE.outcome || DRAG.fishDist <= LANDED_DIST_M) return applyLineMotion(0, 0, dt);
      const cappedRetrieve = Math.min(retrieveM, DRAG.fishDist);
      const moved = applyLineMotion(cappedRetrieve, 0, dt);
      const effectiveRetrieved = LINE.m >= LINE.cap - 1e-6
        ? Math.max(moved.retrieved, cappedRetrieve)
        : moved.retrieved;
      DRAG.fishDist = stepFightDistance(DRAG.fishDist, 0, effectiveRetrieved);
      DRAG.retrieved += effectiveRetrieved;
      DRAG.net -= effectiveRetrieved;
      if (DRAG.fishDist <= LANDED_DIST_M) {
        handleFightWin();
      }
      return moved;
    }
    if (state.castRun && state.bail === 1) return castStep(dt);
    return applyLineMotion(retrieveM, 0, dt);
  }

  const fishWorldTmp = new T.Vector3();
  function pickDemoFocus(clientX, clientY) {
    const hit = pickAt(clientX, clientY);
    if (hit) return hit.point;
    if (!state.demo) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const rodHits = raycaster.intersectObject(rod.group, true);
    if (rodHits.length) return rodHits[0].point;
    marine.getCreaturePosition(fishPosTmp);
    fishWorldTmp.set(fishPosTmp.x, fishPosTmp.y, -fishPosTmp.z);
    if (raycaster.ray.distanceToPoint(fishWorldTmp) < 11) return fishWorldTmp;
    return null;
  }

  function zoomAt(factor, clientX, clientY) {
    if (state.demo) cameraUserFree = true;
    const hitPoint = factor < 1 ? pickDemoFocus(clientX, clientY) : null;
    zoom(factor, hitPoint, !state.demo);
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag = {
      x0: e.clientX,
      y0: e.clientY,
      moved: 0,
      pan: e.button === 2 || e.button === 1 || e.shiftKey,
      t: performance.now(),
      multi: pointers.size > 1,
    };
    canvas.classList.add('is-dragging');
    tip.hidden = true;
    crank = null;
    if (pointers.size === 1 && !drag.pan && isAssembled()) {
      const grabbed = pickAt(e.clientX, e.clientY);
      if (grabbed && CRANK_PARTS[grabbed.object.userData.part]) {
        crankStart(e);
        canvas.classList.add('is-cranking');
      }
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) { hover(e); return; }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (pointers.size === 2) {
      let other;
      pointers.forEach((q, id) => { if (id !== e.pointerId) other = q; });
      const d0 = Math.hypot(p.x - other.x, p.y - other.y);
      const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (d0 > 0 && d1 > 0) zoomAt(d0 / d1, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
      if (state.demo) { cameraUserFree = true; cameraUserPanned = true; }
      pan(dx / 2, dy / 2);
      if (drag) drag.multi = true;
    } else if (crank) {
      crankMove(e);
    } else if (drag && drag.pan) {
      if (state.demo) { cameraUserFree = true; cameraUserPanned = true; }
      pan(dx, dy);
    } else {
      if (state.demo && (Math.abs(dx) > 0 || Math.abs(dy) > 0)) cameraUserFree = true;
      goal.theta -= dx * 0.0085;
      goal.phi = Math.max(0.08, Math.min(Math.PI - 0.08, goal.phi - dy * 0.0085));
    }
    if (drag) drag.moved += Math.abs(dx) + Math.abs(dy);
    p.x = e.clientX;
    p.y = e.clientY;
  });

  function release(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size === 0) {
      canvas.classList.remove('is-dragging', 'is-cranking');
      crank = null;
      if (drag && !drag.multi && drag.moved < 7 && performance.now() - drag.t < 600 && e.type === 'pointerup') {
        const hit = pickAt(e.clientX, e.clientY);
        if (hit) select(hit.object.userData.part);
      }
      drag = null;
    }
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => {
    if (state.hover) { state.hover = null; paint(); }
    tip.hidden = true;
    canvas.classList.remove('is-over', 'is-crank');
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 32 : 1);
    zoomAt(Math.exp(Math.max(-240, Math.min(240, dy)) * 0.0016), e.clientX, e.clientY);
  }, { passive: false });
  canvas.addEventListener('dblclick', (e) => {
    if (!pickAt(e.clientX, e.clientY)) {
      if (state.demo) {
        setDragView(DRAG.view);
      } else {
        select(null); goHome(pickables); setDockActive('hero');
      }
    }
  });

  let hoverAt = 0;
  function hover(e) {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();
    if (now - hoverAt < 40) return;
    hoverAt = now;
    const hit = pickAt(e.clientX, e.clientY);
    const id = hit ? hit.object.userData.part : null;
    const windable = !!(id && CRANK_PARTS[id] && isAssembled());
    if (id !== state.hover) {
      state.hover = id;
      paint();
      canvas.classList.toggle('is-over', !!id && !windable);
      canvas.classList.toggle('is-crank', windable);
    }
    if (id) {
      const r = app.getBoundingClientRect();
      const pc = i18n.partCopy(id, INFO[id], activeReelId);
      tip.textContent = windable ? i18n.t('tipDragToWind', { name: pc.name }) : pc.name;
      tip.hidden = false;
      tip.style.transform = `translate(${e.clientX - r.left + 14}px,${e.clientY - r.top + 16}px)`;
    } else {
      tip.hidden = true;
    }
  }

  /* --------------------------------------------------------------- controls */
  document.getElementById('btn-home').addEventListener('click', () => setCamPreset('hero'));

  function setBail(open) {
    if (open) {
      state.bailCaptured = false;
      cancelDragRun();
    } else {
      stopCast();
      state.bailCaptured = state.bail === 0;
    }
    state.bailTarget = open ? 1 : 0;
    const b = document.getElementById('btn-bail');
    b.setAttribute('aria-pressed', String(open));
    b.textContent = open ? i18n.t('btnBailClose') : i18n.t('btnBailOpen');
  }

  document.getElementById('btn-bail').addEventListener('click', () => {
    if (!isAssembled()) return;
    setBail(!state.bailTarget);
    if (state.bailTarget) { setSpin(false); stopDemoReel(); }
  });

  cutInput.addEventListener('input', (e) => {
    setCutAmount(e.target.value / 100);
  });

  lineReset.addEventListener('click', () => resetLine(LINE_START));

  function stopCast() {
    state.castRun = false;
    castButton.textContent = i18n.t('btnCast');
  }

  function startCast() {
    if (!isAssembled() || state.strip >= 0 || LINE.m <= 0) return;
    setSpin(false);
    stopDemoReel();
    cancelStep();
    state.manualAngle = 0;
    setBail(true);
    state.castElapsed = 0;
    state.castLength = Math.min(5, LINE.m);
    state.castPhase = 0;
    state.castRun = true;
    castButton.textContent = i18n.t('btnCastStop');
    unlockBadge('first-cast');
  }

  function castStep(dt) {
    const step = castReleaseStep(state.castElapsed, dt, 2, state.castLength);
    state.castElapsed = step.nextElapsed;
    const radius = packRadius();
    const movement = applyLineMotion(0, step.payoutM, dt);
    state.castPhase += (movement.paid * 200) / (radius + packRadius());
    if (step.done || LINE.m === 0) stopCast();
    return movement;
  }

  castButton.addEventListener('click', () => {
    if (state.castRun) stopCast();
    else startCast();
  });

  function setStrip(k) {
    cancelStep();
    stopCast();
    state.manualAngle = 0;
    const was = state.strip;
    state.strip = k;
    document.getElementById('btn-strip').setAttribute('aria-pressed', String(k >= 0));
    if (k >= 0) {
      if (state.demo) setDemo(false);
      if (was < 0) {
        setSpin(false);
        setBail(false);
        explodeInput.value = 0;
        state.explode = 0;
        explodeInput.disabled = true;
        select(null);
      }
      if (k >= STRIP_STEPS.length) unlockBadge('master-mechanic');
    } else {
      explodeInput.disabled = false;
    }
    ORDER.forEach((id) => {
      const p = P[id];
      const si = STEP_OF[id] === undefined ? 1e9 : STEP_OF[id];
      p.stTarget = k >= 0 && si < k ? 1 : 0;
      p.g.visible = !(k >= 0 && si < k - 1);
    });
    syncStudioFloor();
    frameStrip();
    renderDetail();
    syncPins();
  }

  function frameStrip() {
    if (state.strip < 0) { goHome(pickables); return; }
    const all = new T.Box3();
    const b = new T.Box3();
    const off = new T.Vector3();
    const sph = new T.Sphere();
    const ease = (t) => t * t * (3 - 2 * t);
    ORDER.forEach((id) => {
      const p = P[id];
      if (!p.g.visible) return;
      b.makeEmpty();
      p.meshes.forEach((m) => { b.expandByObject(m); });
      off.copy(p.sx).multiplyScalar(ease(p.stTarget) - ease(p.st));
      off.z = -off.z;
      b.translate(off);
      all.union(b);
    });
    all.getBoundingSphere(sph);
    goal.target.copy(sph.center);
    goal.r = Math.max(6, Math.min(R_MAX, fitRadius(sph.radius * 0.95)));
    const v = state.strip > 0 ? STRIP_STEPS[state.strip - 1].v : [home.theta, home.phi];
    goal.theta = nearestAngle(v[0], cur.theta);
    goal.phi = v[1];
  }

  document.getElementById('btn-strip').addEventListener('click', () => setStrip(state.strip >= 0 ? -1 : 0));

  function applyMarineFraming(mode, trackOnly = false) {
    getWorldRodTip(rodTipWorldTmp);
    const f = marine.getCameraFraming(mode, rodTipWorldTmp);
    goal.target.set(f.target[0], f.target[1], f.target[2]);
    if (!trackOnly) {
      const neededR = f.span ? fitRadius(f.span) : f.r;
      goal.r = Math.max(4, Math.min(R_MAX, Math.max(f.r, neededR)));
      goal.theta = nearestAngle(f.theta, cur.theta);
      goal.phi = f.phi;
    }
  }

  function frameDemoReel() {
    frameParts(P, ['spool', 'rotor', 'roller', 'dragKnob'], 2.62, 1.38, 1.15);
  }

  function setDragView(viewMode) {
    DRAG.view = viewMode;
    cameraUserFree = false;
    cameraUserPanned = false;
    const isInside = viewMode === 'inside';
    DRAG.look = isInside;
    setCutAmount(isInside ? 1 : 0);
    if (viewMode === 'fight' || viewMode === 'rod' || viewMode === 'fish') {
      applyMarineFraming(viewMode, false);
      setDockActive(viewMode);
    } else if (viewMode === 'reel') {
      frameDemoReel();
      setDockActive('spool');
    } else if (isInside) {
      frameParts(P, ['wTop', 'felt1', 'wEar', 'felt2', 'wKey', 'felt3', 'dragKnob'], 2.55, 1.4, 1.18);
      setDockActive('cutaway');
    }
    const lookBtn = detail.querySelector('[data-dg="look"]');
    if (lookBtn) lookBtn.setAttribute('aria-pressed', String(isInside));
    detail.querySelectorAll('[data-dg-view]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.dgView === viewMode));
    });
    syncPins();
  }

  function setLook(on) {
    setDragView(on ? 'inside' : 'fight');
  }

  let reelHoldPointerId = null;
  let pumpHoldPointerId = null;
  let rpTrackPointerId = null;

  function syncPumpButtons() {
    const active = state.demo && ROD_PITCH.pumping && !CHALLENGE.outcome;
    const disabled = !isAssembled() || !!CHALLENGE.outcome;
    const panelBtn = detail.querySelector('[data-dg="pump-hold"]');
    if (panelBtn) {
      panelBtn.classList.toggle('is-pumping', active);
      panelBtn.setAttribute('aria-pressed', String(active));
      panelBtn.textContent = active ? i18n.t('rodPumping') : i18n.t('rodPumpHold');
      panelBtn.disabled = disabled;
    }
    if (rpPumpBtn) {
      rpPumpBtn.classList.toggle('is-pumping', active);
      rpPumpBtn.setAttribute('aria-pressed', String(active));
      rpPumpBtn.textContent = active ? i18n.t('rodPumpingShort') : i18n.t('rodPumpBtn');
      rpPumpBtn.disabled = disabled;
    }
  }

  function syncRodPitchHud(force = false) {
    if (!rodPitchHudEl) return;
    if (!state.demo) {
      rodPitchHudEl.hidden = true;
      return;
    }
    rodPitchHudEl.hidden = false;
    const degInt = Math.round(ROD_PITCH.deg);
    const zone = classifyRodPitch(ROD_PITCH.deg);
    if (!force && degInt === ROD_PITCH.lastHudDeg && zone === ROD_PITCH.lastHudZone) return;
    ROD_PITCH.lastHudDeg = degInt;
    ROD_PITCH.lastHudZone = zone;
    const pct = Math.max(0, Math.min(100, ((ROD_PITCH.deg - ROD_PITCH_MIN_DEG) / (ROD_PITCH_MAX_DEG - ROD_PITCH_MIN_DEG)) * 100));
    rodPitchHudEl.dataset.zone = zone;
    if (rpDegEl) rpDegEl.textContent = `${degInt}°`;
    if (rpZoneEl) {
      const zoneKeys = {
        low: 'rodZoneLow',
        mid: 'rodZoneMid',
        sweet: 'rodZoneSweet',
        warn: 'rodZoneWarn',
        'high-stick': 'rodZoneHigh',
      };
      rpZoneEl.textContent = i18n.t(zoneKeys[zone] || 'rodZoneSweet');
    }
    if (rpFillEl) rpFillEl.style.height = `${pct.toFixed(1)}%`;
    if (rpThumbEl) rpThumbEl.style.bottom = `${pct.toFixed(1)}%`;
    if (rpTrackEl) {
      rpTrackEl.setAttribute('aria-valuenow', String(degInt));
      rpTrackEl.setAttribute('aria-valuetext', `${degInt}°`);
    }
  }

  function setRodPitchTarget(deg, snapNow = false) {
    const clamped = Math.max(ROD_PITCH_MIN_DEG, Math.min(ROD_PITCH_MAX_DEG, Number.isFinite(deg) ? deg : ROD_PITCH_DEFAULT_DEG));
    ROD_PITCH.targetDeg = clamped;
    if (snapNow) {
      ROD_PITCH.deg = clamped;
      ROD_PITCH.vel = 0;
      applyRootPitch(clamped);
      syncRodPitchHud(true);
    }
  }

  function startRodPump() {
    if (!state.demo || !isAssembled() || CHALLENGE.outcome) return;
    ROD_PITCH.pumping = true;
    setRodPitchTarget(58, false);
    syncPumpButtons();
  }

  function stopRodPump(dropToWindDown = true) {
    pumpHoldPointerId = null;
    if (!ROD_PITCH.pumping) {
      syncPumpButtons();
      return;
    }
    ROD_PITCH.pumping = false;
    if (dropToWindDown && state.demo && !CHALLENGE.outcome) {
      setRodPitchTarget(14, false);
    }
    syncPumpButtons();
  }

  function clearRodPitchInputs() {
    ROD_PITCH.keyUp = false;
    ROD_PITCH.keyDown = false;
    ROD_PITCH.btnUp = false;
    ROD_PITCH.btnDown = false;
    stopRodPump(false);
  }

  function pitchFromTrackClientY(clientY) {
    if (!rpTrackEl) return ROD_PITCH_DEFAULT_DEG;
    const rect = rpTrackEl.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / Math.max(1, rect.height)));
    return ROD_PITCH_MIN_DEG + frac * (ROD_PITCH_MAX_DEG - ROD_PITCH_MIN_DEG);
  }

  if (rpTrackEl) {
    rpTrackEl.addEventListener('pointerdown', (e) => {
      if (!state.demo || CHALLENGE.outcome) return;
      e.preventDefault();
      e.stopPropagation();
      rpTrackPointerId = e.pointerId;
      ROD_PITCH.pumping = false;
      syncPumpButtons();
      try { rpTrackEl.setPointerCapture(e.pointerId); } catch (err) {}
      setRodPitchTarget(pitchFromTrackClientY(e.clientY), false);
    });
    rpTrackEl.addEventListener('pointermove', (e) => {
      if (rpTrackPointerId === null || e.pointerId !== rpTrackPointerId) return;
      e.preventDefault();
      setRodPitchTarget(pitchFromTrackClientY(e.clientY), false);
    });
    const endTrackDrag = (e) => {
      if (rpTrackPointerId !== null && e.pointerId === rpTrackPointerId) rpTrackPointerId = null;
    };
    rpTrackEl.addEventListener('pointerup', endTrackDrag);
    rpTrackEl.addEventListener('pointercancel', endTrackDrag);
    rpTrackEl.addEventListener('keydown', (e) => {
      if (!state.demo || CHALLENGE.outcome) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        setRodPitchTarget(ROD_PITCH.targetDeg + 5, false);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setRodPitchTarget(ROD_PITCH.targetDeg - 5, false);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setRodPitchTarget(ROD_PITCH_MIN_DEG, false);
      } else if (e.key === 'End') {
        e.preventDefault();
        setRodPitchTarget(ROD_PITCH_MAX_DEG, false);
      }
    });
  }

  if (rodPitchHudEl) {
    rodPitchHudEl.addEventListener('wheel', (e) => {
      if (!state.demo || CHALLENGE.outcome) return;
      e.preventDefault();
      e.stopPropagation();
      const step = e.deltaY < 0 ? 5 : -5;
      ROD_PITCH.pumping = false;
      syncPumpButtons();
      setRodPitchTarget(ROD_PITCH.targetDeg + step, false);
    }, { passive: false });
  }

  if (rpUpBtn) {
    rpUpBtn.addEventListener('pointerdown', (e) => {
      if (!state.demo || CHALLENGE.outcome) return;
      e.preventDefault();
      ROD_PITCH.pumping = false;
      ROD_PITCH.btnUp = true;
      setRodPitchTarget(ROD_PITCH.targetDeg + 4, false);
    });
    const stopUp = () => { ROD_PITCH.btnUp = false; };
    rpUpBtn.addEventListener('pointerup', stopUp);
    rpUpBtn.addEventListener('pointercancel', stopUp);
    rpUpBtn.addEventListener('pointerleave', stopUp);
  }
  if (rpDownBtn) {
    rpDownBtn.addEventListener('pointerdown', (e) => {
      if (!state.demo || CHALLENGE.outcome) return;
      e.preventDefault();
      ROD_PITCH.pumping = false;
      ROD_PITCH.btnDown = true;
      setRodPitchTarget(ROD_PITCH.targetDeg - 4, false);
    });
    const stopDown = () => { ROD_PITCH.btnDown = false; };
    rpDownBtn.addEventListener('pointerup', stopDown);
    rpDownBtn.addEventListener('pointercancel', stopDown);
    rpDownBtn.addEventListener('pointerleave', stopDown);
  }
  if (rpPumpBtn) {
    rpPumpBtn.addEventListener('pointerdown', (e) => {
      if (!state.demo || CHALLENGE.outcome) return;
      e.preventDefault();
      pumpHoldPointerId = e.pointerId;
      try { rpPumpBtn.setPointerCapture(e.pointerId); } catch (err) {}
      startRodPump();
    });
    rpPumpBtn.addEventListener('lostpointercapture', () => stopRodPump(true));
  }

  function syncReelHoldButton() {
    const btn = detail.querySelector('[data-dg="reel-hold"]');
    if (!btn) return;
    const active = state.demo && state.demoReeling && !CHALLENGE.outcome;
    btn.classList.toggle('is-reeling', active);
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = active ? i18n.t('dragReeling') : i18n.t('dragHoldToReel');
    btn.disabled = !isAssembled() || !!CHALLENGE.outcome || DRAG.fishDist <= LANDED_DIST_M;
    syncPumpButtons();
  }

  function startDemoReel() {
    if (!state.demo || !isAssembled() || CHALLENGE.outcome || DRAG.fishDist <= LANDED_DIST_M) return;
    cancelStep();
    stopCast();
    if (state.bailTarget) setBail(false);
    // Reeling wakes up an idle hooked fish so it fights back rather than giving an unchallenged catch
    if (!CHALLENGE.active) {
      CHALLENGE.active = true;
      CHALLENGE.phase = 'rest';
      CHALLENGE.phaseTimer = 1.8;
      CHALLENGE.maxDistM = Math.max(CHALLENGE.maxDistM, DRAG.fishDist);
    }
    state.demoReeling = true;
    syncReelHoldButton();
  }

  function stopDemoReel() {
    reelHoldPointerId = null;
    if (!state.demoReeling) {
      syncReelHoldButton();
      return;
    }
    state.demoReeling = false;
    syncReelHoldButton();
  }

  function renderFightOverlay() {
    if (!fightOverlayEl) return;
    if (!state.demo || !CHALLENGE.outcome || overlayDismissed) {
      fightOverlayEl.hidden = true;
      return;
    }
    const isEscaped = CHALLENGE.outcome === 'escaped';
    const isSquid = DRAG.fish === 'squid' || DRAG.fish === 'bigsquid';
    const isTuna = isTunaSpecies(DRAG.fish);
    fightOverlayEl.dataset.outcome = CHALLENGE.outcome;

    if (isEscaped) {
      foKicker.textContent = i18n.t('overlayEscapedKicker');
      foTitle.textContent = i18n.t('overlayEscapedTitle');
      if (CHALLENGE.failReason === 'spooled') {
        foReason.textContent = i18n.t('failSpooled');
        foTip.textContent = i18n.t('tipSpooled');
      } else if (CHALLENGE.failReason === 'reeled-against-push') {
        foReason.textContent = i18n.t('failReeledPush');
        foTip.textContent = i18n.t('tipReeledPush');
      } else if (CHALLENGE.failReason === 'high-stick') {
        foReason.textContent = i18n.t('failHighStick');
        foTip.textContent = i18n.t('tipHighStick');
      } else if (CHALLENGE.failReason === 'rod-too-low') {
        foReason.textContent = i18n.t('failRodTooLow');
        foTip.textContent = i18n.t('tipRodTooLow');
      } else if (CHALLENGE.failReason === 'slack-line') {
        foReason.textContent = i18n.t('failSlackLine');
        foTip.textContent = i18n.t('tipSlackLine');
      } else {
        foReason.textContent = i18n.t(isTuna ? 'failDragTightTuna' : isSquid ? 'failDragTightSquid' : 'failDragTightBass');
        foTip.textContent = i18n.t(isTuna ? 'tipDragTightTuna' : isSquid ? 'tipDragTightSquid' : 'tipDragTightBass');
      }
      foRetry.textContent = i18n.t('overlayRetry');
    } else {
      foKicker.textContent = i18n.t('overlayWonKicker');
      foTitle.textContent = i18n.t('overlayWonTitle');
      foReason.textContent = i18n.t(isTuna ? 'overlayWonReasonTuna' : 'overlayWonReason', { species: i18n.fishName(DRAG.fish).toLowerCase() });
      foTip.textContent = i18n.t('overlayWonTip');
      foRetry.textContent = i18n.t('overlayFightAgain');
    }
    foDismiss.textContent = i18n.t('overlayInspect');

    const peakVal = Math.max(CHALLENGE.peakPull, DRAG.peak, speciesReelLoad(DRAG.fish));
    const maxDistVal = Math.max(CHALLENGE.maxDistM, DRAG.fishDist, DRAG.startDist);
    const timeVal = Math.max(0.1, CHALLENGE.fightElapsed || DRAG.t);
    foStats.innerHTML =
      `<div><span>${esc(i18n.t('overlayStatPeak'))}</span><b>${peakVal.toFixed(1)} kgf</b></div>` +
      `<div><span>${esc(i18n.t('overlayStatMaxDist'))}</span><b>${maxDistVal.toFixed(1)} m</b></div>` +
      `<div><span>${esc(i18n.t('overlayStatTime'))}</span><b>${timeVal.toFixed(1)} s</b></div>`;

    fightOverlayEl.hidden = false;
  }

  function syncFightHudAndDanger() {
    if (!state.demo || CHALLENGE.outcome) {
      if (fightHudPillEl) fightHudPillEl.hidden = true;
      if (dangerVignetteEl) {
        dangerVignetteEl.style.opacity = '0';
        dangerVignetteEl.classList.remove('is-critical');
      }
      return;
    }

    if (dangerVignetteEl) {
      const alpha = CHALLENGE.stress > 38 ? Math.min(1, (CHALLENGE.stress - 38) / 56) : 0;
      dangerVignetteEl.style.opacity = alpha.toFixed(2);
      dangerVignetteEl.classList.toggle('is-critical', CHALLENGE.stress >= 72);
    }

    if (fightHudPillEl) {
      if (TUNA_CAST.active) {
        const castProg = Math.min(1, TUNA_CAST.elapsed / TUNA_CAST.duration);
        fightHudPillEl.textContent = i18n.t(castProg >= 0.80 ? 'hudTunaBlowup' : 'hudCastingPopper');
        fightHudPillEl.dataset.tone = castProg >= 0.80 ? 'danger' : 'warn';
        fightHudPillEl.hidden = false;
        return;
      }
      const code = CHALLENGE.warningCode;
      if (!code) {
        fightHudPillEl.hidden = true;
      } else {
        const MAP = {
          'stop-reeling': { key: 'hudStopReeling', tone: 'danger' },
          'drag-tight': { key: 'hudDragTight', tone: 'danger' },
          'high-stick': { key: 'hudHighStick', tone: 'danger' },
          'raise-rod': { key: 'hudRaiseRod', tone: 'danger' },
          'slack-line': { key: 'hudSlackLine', tone: 'warn' },
          'low-spool': { key: 'hudLowSpool', tone: 'danger' },
          telegraph: { key: 'hudTelegraph', tone: 'warn' },
          'reel-now': { key: 'hudReelNow', tone: 'rest' },
          'hold-drag': { key: isStella ? 'hudHoldDragStella' : 'hudHoldDrag', tone: 'surge' },
          'tuna-horizontal': { key: 'hudTunaHorizontal', tone: 'surge' },
          'tuna-dive': { key: 'hudTunaDive', tone: 'danger' },
          'tuna-circling': { key: 'hudTunaCircling', tone: 'rest' },
          'tuna-circle-rush': { key: 'hudTunaCircleRush', tone: 'warn' },
        };
        const cfg = MAP[code];
        if (cfg) {
          fightHudPillEl.textContent = i18n.t(cfg.key);
          fightHudPillEl.dataset.tone = cfg.tone;
          fightHudPillEl.hidden = false;
        } else {
          fightHudPillEl.hidden = true;
        }
      }
    }
  }

  function handleFightEscape() {
    if (CHALLENGE.outcome !== 'escaped') {
      CHALLENGE.outcome = 'escaped';
      CHALLENGE.phase = 'escaped';
    }
    DRAG.run = false;
    DRAG.omega = 0;
    DRAG.v = 0;
    DRAG.pull = 0;
    DRAG.status = CHALLENGE.failReason === 'spooled' ? 'Line exhausted' : 'Escaped';
    stopDemoReel();
    clearRodPitchInputs();
    setSpin(false);
    stopDrag(true);
    overlayDismissed = false;
    playEscapeSound();
    triggerHitStop(GAME_FEEL, 0.075, reduceMotion);
    addCameraTrauma(GAME_FEEL, 0.72, reduceMotion);
    syncPumpCallout();
    renderFightOverlay();
    syncFightHudAndDanger();
    say(`${i18n.t('overlayEscapedTitle')}. ${foReason ? foReason.textContent : ''}`);
    updateDragReadouts();
    drawDragChart();
  }

  function handleFightWin() {
    if (CHALLENGE.outcome) return;
    CHALLENGE.outcome = 'won';
    CHALLENGE.phase = 'won';
    CHALLENGE.failReason = null;
    CHALLENGE.stress = Math.min(CHALLENGE.stress, 15);
    CHALLENGE.stressRate = 0;
    CHALLENGE.warningCode = null;
    DRAG.run = false;
    DRAG.omega = 0;
    DRAG.v = 0;
    DRAG.pull = 0;
    DRAG.status = 'Landed';
    stopDemoReel();
    clearRodPitchInputs();
    setSpin(false);
    stopDrag(true);
    overlayDismissed = false;
    const refPeak = Math.max(CHALLENGE.peakPull, DRAG.peak) || speciesReelLoad(DRAG.fish);
    DRAG.verdict = evaluateFightVerdict({
      species: DRAG.fish,
      peakPull: refPeak,
      dragSetting: DRAG.kg,
      netOut: DRAG.net,
      grossOut: DRAG.out,
      status: DRAG.status,
      fishDistM: DRAG.fishDist,
    });
    const rec = playground.recordCatch(DRAG.verdict, { pumpCount: CHALLENGE.pumpCount });
    syncPlaygroundUI();
    if (rec.badge) showToast(rec.badge);
    if (rec.extraBadge) setTimeout(() => showToast(rec.extraBadge), 1800);
    playVictorySound();
    triggerHitStop(GAME_FEEL, 0.05, reduceMotion);
    addCameraTrauma(GAME_FEEL, 0.28, reduceMotion);
    syncPumpCallout();
    renderFightOverlay();
    syncFightHudAndDanger();
    const vc = i18n.verdictCopy(DRAG.verdict);
    say(`${vc.title} ${dragSummary()}`);
    updateDragReadouts();
    drawDragChart();
  }

  if (foRetry) {
    foRetry.addEventListener('click', () => {
      overlayDismissed = false;
      restoreDragFill();
      if (!cameraUserFree && (DRAG.view === 'fight' || DRAG.view === 'fish')) {
        applyMarineFraming(DRAG.view, false);
      }
      startRun();
    });
  }
  if (foDismiss) {
    foDismiss.addEventListener('click', () => {
      overlayDismissed = true;
      renderFightOverlay();
    });
  }

  function syncMarineImmediate() {
    const currentLimit = dragLimit(DRAG.kg, LINE.rFull, packRadius(), DRAG.omega > 0);
    getWorldRodTip(rodTipWorldTmp);
    marine.update({
      dt: 0,
      snap: true,
      elapsed: performance.now() / 1000,
      pullKgf: DRAG.run ? DRAG.pull : 0.08,
      dragLimitKgf: currentLimit,
      slipSpeedMs: DRAG.v,
      fishDistM: DRAG.fishDist,
      startDistM: DRAG.startDist,
      reeling: state.demoReeling,
      running: DRAG.run,
      escaped: CHALLENGE.outcome === 'escaped',
      escapeElapsed: CHALLENGE.escapeElapsed,
      rodTipPos: rodTipWorldTmp,
      tunaMode: CHALLENGE.tunaMode,
      tunaDepthM: CHALLENGE.tunaDepthM,
      tunaCirclePhase: CHALLENGE.tunaCirclePhase,
    });
    marine.getCreaturePosition(fishPosTmp);
    rod.update({
      dt: 0,
      elapsed: performance.now() / 1000,
      pullKgf: CHALLENGE.outcome === 'escaped' ? 0 : (DRAG.run ? DRAG.pull : (DRAG.fishDist > LANDED_DIST_M ? 0.08 : 0)),
      slipSpeedMs: DRAG.v,
      fishPos: fishPosTmp,
      rodPitchDeg: ROD_PITCH.deg,
    });
  }

  function setDemo(on) {
    state.demo = on;
    setSpin(false);
    stopDemoReel();
    cancelStep();
    cameraUserFree = false;
    cameraUserPanned = false;
    document.getElementById('btn-drag').setAttribute('aria-pressed', String(on));
    document.getElementById('panel').classList.toggle('demo', on);
    detail.setAttribute('aria-live', on ? 'off' : 'polite');
    marine.setVisible(on);
    rod.setVisible(on);
    if (ghostGroup) ghostGroup.visible = !on;
    syncDockVisibility();
    if (on) {
      if (state.strip >= 0) setStrip(-1);
      stopCast();
      setBail(false);
      DRAG.entryFill = LINE.m;
      DRAG.fillChoice = 'current';
      DRAG.fishDist = DRAG.startDist;
      overlayDismissed = false;
      resetFightChallenge(CHALLENGE, DRAG.startDist);
      resetDragRun();
      clearRodPitchInputs();
      setRodPitchTarget(ROD_PITCH_DEFAULT_DEG, true);
      explodeInput.value = 0;
      state.explode = 0;
      applyExplode();
      marine.setSpecies(DRAG.fish);
      syncMarineImmediate();
      state.selected = null;
      paint();
      DRAG.view = 'fight';
      DRAG.look = false;
      setCutAmount(0);
      applyMarineFraming('fight', false);
      setDockActive('fight');
    } else {
      cancelTunaCast();
      cancelDragRun();
      clearRodPitchInputs();
      resetGameFeel(GAME_FEEL);
      syncPumpCallout();
      ROD_PITCH.retrieveMult = 1.0;
      setRodPitchTarget(0, true);
      overlayDismissed = false;
      resetFightChallenge(CHALLENGE, DRAG.startDist);
      renderFightOverlay();
      syncFightHudAndDanger();
      if (DRAG.look) {
        DRAG.look = false;
        setCutAmount(0);
      }
      setDockActive('hero');
    }
    syncStudioFloor();
    syncRodPitchHud(true);
    renderDetail();
    renderFightOverlay();
    syncFightHudAndDanger();
    syncPins();
    resizeSoon();
  }

  document.getElementById('btn-drag').addEventListener('click', () => {
    const on = !state.demo;
    setDemo(on);
    if (!on) goHome(pickables);
  });

  function cancelDragRun() {
    if (!DRAG.run) return;
    DRAG.run = false;
    DRAG.omega = 0;
    DRAG.v = 0;
    DRAG.status = 'Paused';
    stopDrag(true);
    updateDragReadouts();
    drawDragChart();
  }

  function resetDragRun() {
    cancelDragRun();
    DRAG.t = 0;
    DRAG.pull = 0;
    DRAG.out = 0;
    DRAG.net = 0;
    DRAG.retrieved = 0;
    DRAG.peak = 0;
    DRAG.hist = [];
    DRAG.hoverT = null;
    DRAG.verdict = null;
    DRAG.status = 'Holding';
    say('');
  }

  function cancelTunaCast() {
    if (!TUNA_CAST.active) return;
    TUNA_CAST.active = false;
    TUNA_CAST.elapsed = 0;
    TUNA_CAST.splashPlayed = false;
    TUNA_CAST.strikePlayed = false;
    TUNA_CAST.paidM = 0;
  }

  function restoreDragFill() {
    cancelTunaCast();
    resetDragRun();
    clearRodPitchInputs();
    resetGameFeel(GAME_FEEL);
    syncPumpCallout();
    if (state.demo) setRodPitchTarget(ROD_PITCH_DEFAULT_DEG, true);
    overlayDismissed = false;
    resetFightChallenge(CHALLENGE, DRAG.startDist);
    DRAG.fishDist = DRAG.startDist;
    DRAG.spool = 0;
    turnSpool();
    resetLine(DRAG.fillChoice === 'current' ? DRAG.entryFill : Number(DRAG.fillChoice));
    renderFightOverlay();
    syncFightHudAndDanger();
    if (state.demo) syncMarineImmediate();
  }

  function launchSurgeFromCurrentPosition() {
    resetDragRun();
    marine.setSpecies(DRAG.fish);
    DRAG.run = true;
    DRAG.status = state.bailCaptured ? 'Holding' : 'Closing bail';
    const isCircleRush = isTunaSpecies(DRAG.fish) && CHALLENGE.tunaMode === 'circle-rush';
    const surgeAmp = speciesSurgeAmp(DRAG.fish) * (isCircleRush ? 0.62 : 1.0);
    playSurgeSplash(surgeAmp);
    addCameraTrauma(GAME_FEEL, (isCircleRush ? 0.14 : 0.22) + surgeAmp * 0.14, reduceMotion);
    triggerHitStop(GAME_FEEL, isCircleRush ? 0.022 : 0.035, reduceMotion);
    updateDragReadouts();
    drawDragChart();
  }

  function beginImmediateFightRun() {
    beginFightSurge(CHALLENGE, DRAG.fishDist, DRAG.fish);
    marine.setSpecies(DRAG.fish);
    DRAG.run = true;
    DRAG.status = state.bailCaptured ? 'Holding' : 'Closing bail';
    const surgeAmp = speciesSurgeAmp(DRAG.fish);
    playSurgeSplash(surgeAmp);
    addCameraTrauma(GAME_FEEL, 0.24 + surgeAmp * 0.16, reduceMotion);
    triggerHitStop(GAME_FEEL, 0.04, reduceMotion);
    if (!cameraUserFree && DRAG.view === 'fight') applyMarineFraming('fight', false);
    renderFightOverlay();
    syncFightHudAndDanger();
    updateDragReadouts();
    drawDragChart();
  }

  function startRun() {
    if (!isAssembled() || TUNA_CAST.active) return;
    stopCast();
    stopDemoReel();
    soundCtx();
    const shouldResetFill = !!CHALLENGE.outcome || LINE.m <= 0.05 || DRAG.status === 'Line exhausted';
    const isFreshCast = reelMeta.castToStrike && (shouldResetFill || !CHALLENGE.active);

    if (shouldResetFill) {
      restoreDragFill();
    } else {
      resetDragRun();
    }

    if (isFreshCast) {
      // Offshore Tuna Casting sequence: open bail -> ballistic topwater popper cast -> surface blowup -> screaming drag run!
      setBail(true);
      TUNA_CAST.active = true;
      TUNA_CAST.elapsed = 0;
      TUNA_CAST.duration = reduceMotion ? 0.35 : 2.1;
      TUNA_CAST.splashPlayed = false;
      TUNA_CAST.strikePlayed = false;
      TUNA_CAST.targetDistM = DRAG.startDist;
      TUNA_CAST.paidM = 0;
      DRAG.fishDist = DRAG.startDist;
      DRAG.status = 'Holding';
      marine.setSpecies(DRAG.fish);
      playSurgeSplash(0.55);
      addCameraTrauma(GAME_FEEL, 0.16, reduceMotion);
      renderFightOverlay();
      syncFightHudAndDanger();
      updateDragReadouts();
      drawDragChart();
      return;
    }

    setBail(false);
    beginImmediateFightRun();
  }

  // Tactile Hold-to-Reel and Hold-to-Pump buttons
  detail.addEventListener('pointerdown', (e) => {
    const reelBtn = e.target.closest('[data-dg="reel-hold"]');
    if (reelBtn && !reelBtn.disabled) {
      e.preventDefault();
      reelHoldPointerId = e.pointerId;
      try { reelBtn.setPointerCapture(e.pointerId); } catch (err) {}
      startDemoReel();
      return;
    }
    const pumpBtn = e.target.closest('[data-dg="pump-hold"]');
    if (pumpBtn && !pumpBtn.disabled) {
      e.preventDefault();
      pumpHoldPointerId = e.pointerId;
      try { pumpBtn.setPointerCapture(e.pointerId); } catch (err) {}
      startRodPump();
    }
  });
  window.addEventListener('pointerup', (e) => {
    if (reelHoldPointerId !== null && e.pointerId === reelHoldPointerId) stopDemoReel();
    if (pumpHoldPointerId !== null && e.pointerId === pumpHoldPointerId) stopRodPump(true);
  });
  window.addEventListener('pointercancel', (e) => {
    if (reelHoldPointerId !== null && e.pointerId === reelHoldPointerId) stopDemoReel();
    if (pumpHoldPointerId !== null && e.pointerId === pumpHoldPointerId) stopRodPump(true);
  });
  detail.addEventListener('lostpointercapture', (e) => {
    if (e.target && e.target.closest && e.target.closest('[data-dg="reel-hold"]')) stopDemoReel();
    if (e.target && e.target.closest && e.target.closest('[data-dg="pump-hold"]')) stopRodPump(true);
  });
  detail.addEventListener('keydown', (e) => {
    const reelBtn = e.target.closest && e.target.closest('[data-dg="reel-hold"]');
    if (reelBtn && !reelBtn.disabled && (e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startDemoReel();
      return;
    }
    const pumpBtn = e.target.closest && e.target.closest('[data-dg="pump-hold"]');
    if (pumpBtn && !pumpBtn.disabled && (e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startRodPump();
    }
  });
  detail.addEventListener('keyup', (e) => {
    const reelBtn = e.target.closest && e.target.closest('[data-dg="reel-hold"]');
    if (reelBtn && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      stopDemoReel();
      return;
    }
    const pumpBtn = e.target.closest && e.target.closest('[data-dg="pump-hold"]');
    if (pumpBtn && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      stopRodPump(true);
    }
  });
  detail.addEventListener('focusout', (e) => {
    if (e.target && e.target.closest && e.target.closest('[data-dg="reel-hold"]')) stopDemoReel();
    if (e.target && e.target.closest && e.target.closest('[data-dg="pump-hold"]')) stopRodPump(true);
  });
  window.addEventListener('blur', () => { stopDemoReel(); clearRodPitchInputs(); });

  detail.addEventListener('click', (e) => {
    const f = e.target.closest('[data-fish]');
    if (f) {
      if (f.dataset.fish === DRAG.fish) return;
      stopDemoReel();
      setSpin(false);
      DRAG.fish = f.dataset.fish;
      marine.setSpecies(DRAG.fish);
      restoreDragFill();
      detail.querySelectorAll('[data-fish]').forEach((b) => b.setAttribute('aria-pressed', String(b === f)));
      if (!cameraUserFree && (DRAG.view === 'fight' || DRAG.view === 'fish')) {
        applyMarineFraming(DRAG.view, false);
      }
      updateDragReadouts();
      drawDragChart();
      return;
    }
    const vw = e.target.closest('[data-dg-view]');
    if (vw) {
      setDragView(vw.dataset.dgView);
      return;
    }
    const b = e.target.closest('[data-dg]');
    if (!b) return;
    const v = b.dataset.dg;
    if (v === 'go') startRun();
    else if (v === 'look') setLook(!DRAG.look);
    else if (v === 'sound') setSound(!SND.on);
    else if (v === 'reset') {
      stopDemoReel();
      setSpin(false);
      restoreDragFill();
      if (!cameraUserFree && (DRAG.view === 'fight' || DRAG.view === 'fish')) {
        applyMarineFraming(DRAG.view, false);
      }
      updateDragReadouts();
      drawDragChart();
    }
    else if (v === 'exit') { setDemo(false); goHome(pickables); }
  });

  detail.addEventListener('input', (e) => {
    if (e.target.id === 'drag-kg') {
      DRAG.kg = +e.target.value;
      applyDrag();
      applyExplode();
      updateDragReadouts();
      drawDragChart();
    } else if (e.target.id === 'drag-dist') {
      DRAG.startDist = Math.max(reelMeta.minHookDistM, Math.min(reelMeta.maxHookDistM, Math.round(+e.target.value)));
      stopDemoReel();
      setSpin(false);
      restoreDragFill();
      if (!cameraUserFree && (DRAG.view === 'fight' || DRAG.view === 'fish')) {
        applyMarineFraming(DRAG.view, false);
      }
      updateDragReadouts();
      drawDragChart();
    }
  });

  detail.addEventListener('change', (e) => {
    if (e.target.id !== 'dg-fill') return;
    DRAG.fillChoice = e.target.value;
    stopDemoReel();
    setSpin(false);
    restoreDragFill();
    updateDragReadouts();
    drawDragChart();
  });

  function dragStep(dt, retrieveM) {
    if (dt <= 0) return { retrieved: 0, paid: 0, gain: 0 };
    const f = FISH[DRAG.fish];
    const radius = packRadius() / 100;
    const fullRadius = LINE.rFull / 100;
    if (!DRAG.hist.length) {
      DRAG.hist.push({
        t: 0,
        pull: fishPull(f, 0),
        limit: dragLimit(DRAG.kg, fullRadius, radius, false),
        out: 0,
        net: 0,
        slipping: false,
        status: 'Holding',
      });
    }
    DRAG.t += dt;
    const isCircleRush = isTunaSpecies(DRAG.fish) && CHALLENGE.tunaMode === 'circle-rush';
    const runEnd = isCircleRush ? f.end * 0.42 : f.end;
    const rawFishPull = DRAG.t < runEnd ? fishPull(f, DRAG.t - dt / 2) : 0;
    const tunaRunScale = isTunaSpecies(DRAG.fish)
      ? (Number.isFinite(CHALLENGE.tunaRushScale)
        ? CHALLENGE.tunaRushScale
        : (CHALLENGE.tunaRunIndex <= 1 ? 1.0 : CHALLENGE.tunaRunIndex === 2 ? 0.92 : 0.80))
      : 1.0;
    DRAG.pull = rawFishPull * tunaRunScale;
    DRAG.peak = Math.max(DRAG.peak, DRAG.pull);
    const motion = advanceDrag(DRAG.omega, DRAG.pull, DRAG.kg, fullRadius, radius, dt);
    const payoutM = motion.angle * radius;
    const cappedRetrieve = Math.min(retrieveM || 0, Math.max(0, DRAG.fishDist + payoutM));
    const moved = applyLineMotion(cappedRetrieve, payoutM, dt);
    const effectiveRetrieved = LINE.m >= LINE.cap - 1e-6
      ? Math.max(moved.retrieved, cappedRetrieve)
      : moved.retrieved;
    DRAG.fishDist = stepFightDistance(DRAG.fishDist, moved.paid, effectiveRetrieved);
    const turn = moved.paid / ((radius + packRadius() / 100) / 2);
    const exhausted = LINE.m <= 1e-8 && (moved.gain < 0 || moved.retrieved === 0);
    const landedClose = effectiveRetrieved > 0 && DRAG.fishDist <= LANDED_DIST_M;
    DRAG.omega = (exhausted || landedClose) ? 0 : motion.omega;
    DRAG.v = moved.paid / dt;
    DRAG.out += moved.paid;
    DRAG.retrieved += effectiveRetrieved;
    DRAG.net += moved.paid - effectiveRetrieved;
    const slipping = moved.paid > 0;
    if (slipping) { DRAG.spool += turn; turnSpool(); }
    const status = exhausted ? 'Line exhausted' : landedClose ? 'Landed' : slipping ? 'Slipping' : 'Holding';
    if (status !== DRAG.status) {
      DRAG.status = status;
      const statusTxt = i18n.dragStatusLabel(status);
      say(status === 'Line exhausted' || status === 'Landed' ? statusTxt : i18n.t('dragAnnounceSpool', { status: statusTxt.toLowerCase() }));
    }
    DRAG.hist.push({ t: DRAG.t, pull: DRAG.pull, limit: motion.limit, out: DRAG.out, net: DRAG.net, slipping, status });
    if (exhausted) {
      CHALLENGE.failReason = 'spooled';
      CHALLENGE.stress = 100;
      handleFightEscape();
    } else if (landedClose) {
      handleFightWin();
    } else if (DRAG.t >= runEnd && DRAG.omega === 0) {
      // Surge survived! Fish enters calm rest window OR exhausted boatside death-circles for Red Tuna!
      DRAG.run = false;
      DRAG.v = 0;
      DRAG.pull = 0;
      DRAG.status = 'Holding';
      stopDrag(false);
      enterFightRest(CHALLENGE, DRAG.fish);
      if (!cameraUserFree && DRAG.view === 'fight' && isTunaSpecies(DRAG.fish)) {
        applyMarineFraming('fight', false);
      }
      syncFightHudAndDanger();
      updateDragReadouts();
      drawDragChart();
    } else {
      dragSound((DRAG_TEETH * turn) / (Math.PI * 2), dt, DRAG.v);
    }
    return moved;
  }

  function say(text) {
    const l = document.getElementById('dg-live');
    if (l) l.textContent = text;
  }

  function dragSummary() {
    const netLabel = DRAG.net < -0.05 ? i18n.t('dragSummaryNetRetrieved') : i18n.t('dragSummaryNetOut');
    const exhausted = DRAG.status === 'Line exhausted' ? i18n.t('dragSummaryExhausted') : '';
    return i18n.t('dragSummary', {
      peak: DRAG.peak.toFixed(1),
      netLabel,
      net: Math.abs(DRAG.net).toFixed(1),
      exhausted,
    });
  }

  function updateDragReadouts() {
    const o = document.getElementById('drag-out');
    if (!o) return;
    o.textContent = i18n.t('dragValue', { kg: DRAG.kg.toFixed(1) });
    document.getElementById('drag-kg').setAttribute('aria-valuetext', i18n.t('dragValueAria', { kg: DRAG.kg.toFixed(1) }));
    const distOut = document.getElementById('drag-dist-out');
    if (distOut) distOut.textContent = `${DRAG.startDist} m`;
    const distInput = document.getElementById('drag-dist');
    if (distInput && Number(distInput.value) !== DRAG.startDist) distInput.value = String(DRAG.startDist);

    const done = !DRAG.run && DRAG.hist.length > 0;
    document.getElementById('dg-pull-l').textContent = done ? i18n.t('dragPeakPullLabel') : i18n.t('dragPullLabel');
    document.getElementById('dg-pull').textContent = DRAG.hist.length ? `${(done ? DRAG.peak : DRAG.pull).toFixed(1)} kgf` : '–';
    const st = document.getElementById('dg-status');
    st.textContent = i18n.dragStatusLabel(DRAG.status);
    st.className = 'st' + (DRAG.status === 'Slipping' ? ' slip' : '');

    const distVal = document.getElementById('dg-dist-val');
    if (distVal) distVal.textContent = `${DRAG.fishDist.toFixed(1)} m`;
    const bendVal = document.getElementById('dg-bend');
    const bendDeg = Math.round(rod.getBendAngleDeg());
    lastDisplayedBend = bendDeg;
    if (bendVal) bendVal.textContent = `${bendDeg}°`;

    const gross = document.getElementById('dg-gross');
    if (gross) {
      const showGross = DRAG.out >= 0.05 || DRAG.retrieved >= 0.05;
      gross.hidden = !showGross;
      if (showGross) {
        const netLabel = DRAG.net < -0.05 ? i18n.t('dragNetRetrievedLabel') : i18n.t('dragNetOutLabel');
        gross.textContent = `${netLabel}: ${Math.abs(DRAG.net).toFixed(1)} m · ${i18n.t('dragGrossSummary', { out: DRAG.out.toFixed(1), retrieved: DRAG.retrieved.toFixed(1) })}`;
      }
    }

    const meter = document.getElementById('dg-meter');
    const meterLabel = document.getElementById('dg-meter-label');
    const meterPct = document.getElementById('dg-meter-pct');
    const meterBar = document.getElementById('dg-meter-bar');
    if (meter && meterBar) {
      const currentLimit = dragLimit(DRAG.kg, LINE.rFull, packRadius(), DRAG.omega > 0);
      const activePull = DRAG.run
        ? DRAG.pull
        : (state.demoReeling && DRAG.fishDist > LANDED_DIST_M ? speciesReelLoad(DRAG.fish) : 0);
      const tState = computeTensionState({
        species: DRAG.fish,
        pullKgf: activePull,
        dragLimitKgf: currentLimit,
        slipSpeedMs: DRAG.v,
        lineLeftM: LINE.m,
      });
      meter.dataset.level = tState.level;
      meterBar.dataset.level = tState.level;
      meterBar.style.width = `${tState.pct}%`;
      if (meterLabel) meterLabel.textContent = i18n.tensionLabel(tState.code);
      if (meterPct) meterPct.textContent = `${tState.pct}%`;
    }

    const stressBox = document.getElementById('dg-stress');
    const stressVal = document.getElementById('dg-stress-val');
    const stressBar = document.getElementById('dg-stress-bar');
    if (stressBox && stressBar) {
      const pct = Math.round(Math.max(0, Math.min(100, CHALLENGE.stress)));
      const level = pct >= 65 ? 'danger' : pct >= 28 ? 'warn' : 'safe';
      stressBox.dataset.level = level;
      stressBar.style.width = `${pct}%`;
      if (stressVal) {
        const tag = level === 'danger' ? i18n.t('dragStressCritical') : level === 'warn' ? i18n.t('dragStressWarn') : i18n.t('dragStressSafe');
        stressVal.textContent = `${tag} · ${pct}%`;
      }
    }

    const tunaBox = document.getElementById('dg-tuna-telemetry');
    if (tunaBox && isStella) {
      const mode = TUNA_CAST.active
        ? 'casting'
        : CHALLENGE.outcome === 'won'
          ? 'landed'
          : DRAG.run && CHALLENGE.tunaMode === 'circle-rush'
            ? 'circle-rush'
            : CHALLENGE.phase === 'circling' || CHALLENGE.tunaMode === 'circling'
              ? 'circling'
              : DRAG.run && CHALLENGE.tunaMode === 'dive'
                ? 'dive'
                : DRAG.run && CHALLENGE.tunaMode === 'horizontal'
                  ? 'horizontal'
                  : CHALLENGE.active
                    ? 'rest'
                    : 'ready';
      tunaBox.dataset.mode = mode;
      const phaseKey = mode === 'dive'
        ? 'tunaPhaseDive'
        : mode === 'horizontal'
          ? 'tunaPhaseHorizontal'
          : mode === 'circle-rush'
            ? 'tunaPhaseCircleRush'
            : mode === 'circling'
              ? 'tunaPhaseCircling'
              : mode === 'casting'
                ? 'tunaPhaseCasting'
                : mode === 'rest'
                  ? 'tunaPhaseRest'
                  : 'tunaPhaseReady';
      const phaseEl = document.getElementById('dg-tuna-phase');
      const depthEl = document.getElementById('dg-tuna-depth');
      const stamEl = document.getElementById('dg-tuna-stamina');
      if (phaseEl) phaseEl.textContent = i18n.t(phaseKey);
      if (depthEl) depthEl.textContent = `${CHALLENGE.tunaDepthM.toFixed(1)} m`;
      if (stamEl) stamEl.textContent = `${Math.round(CHALLENGE.tunaStamina)}%`;
    }

    const goBtn = detail.querySelector('[data-dg="go"]');
    if (goBtn) {
      goBtn.disabled = TUNA_CAST.active;
      goBtn.textContent = TUNA_CAST.active
        ? i18n.t('dragCastingNow')
        : CHALLENGE.active && !CHALLENGE.outcome
          ? i18n.t('dragNextSurge')
          : i18n.t(isStella ? 'dragCastPopper' : 'dragStartFight');
    }

    const verdictEl = document.getElementById('dg-verdict');
    if (verdictEl) {
      if (DRAG.verdict && !DRAG.run && CHALLENGE.outcome === 'won') {
        const vc = i18n.verdictCopy(DRAG.verdict);
        verdictEl.hidden = false;
        verdictEl.dataset.tone = DRAG.verdict.tone;
        verdictEl.className = `dg-verdict is-${DRAG.verdict.tone}`;
        verdictEl.innerHTML =
          `<h3 class="dg-verdict-title">${esc(vc.title)}</h3>` +
          `<p class="dg-verdict-detail">${esc(vc.detail)}</p>`;
      } else {
        verdictEl.hidden = true;
      }
    }

    syncReelHoldButton();
    const chart = document.getElementById('dg-canvas');
    if (chart) {
      if (done) chart.setAttribute('aria-label', i18n.t('chartAriaDone', { summary: dragSummary() }));
      else if (!DRAG.hist.length) chart.setAttribute('aria-label', i18n.t('chartAriaIdle'));
    }
  }

  detail.addEventListener('pointermove', (e) => {
    if (e.target.id !== 'dg-canvas' || !DRAG.hist.length) return;
    const r = e.target.getBoundingClientRect();
    const seconds = Math.max(FISH[DRAG.fish].end, DRAG.t);
    const fraction = (e.clientX - r.left - DRAG_CHART_LEFT) / Math.max(1, r.width - DRAG_CHART_LEFT - DRAG_CHART_RIGHT);
    DRAG.hoverT = Math.max(0, Math.min(seconds, fraction * seconds));
    drawDragChart();
  });
  detail.addEventListener('pointerout', (e) => {
    if (e.target.id === 'dg-canvas' && DRAG.hoverT !== null) {
      DRAG.hoverT = null;
      drawDragChart();
    }
  });

  document.getElementById('btn-spin').addEventListener('click', () => setSpin(!state.spin));
  document.getElementById('btn-xray').addEventListener('click', () => setXray(!state.xray));

  let stepRemaining = 0;
  function cancelStep() { stepRemaining = 0; }
  function takeStepAngle(dt) {
    if (!isAssembled() || state.strip >= 0 || crank || state.castRun) cancelStep();
    let amount = Math.PI * 2 * dt * state.speed;
    if (stepRemaining - amount < 1e-10) amount = stepRemaining;
    stepRemaining -= amount;
    return amount;
  }

  stepButton.addEventListener('click', () => {
    if (!isAssembled() || state.strip >= 0 || crank || state.castRun || stepRemaining > 0) return;
    setSpin(false);
    stepRemaining = Math.PI * 2;
    if (reduceMotion) {
      const duration = 1 / state.speed;
      const count = Math.ceil(duration * 120);
      for (let k = 0; k < count; k++) simulateStep(duration / count, 0);
    }
  });

  (function () {
    function sync() {
      state.speed = speedInput.value / 100;
      speedOut.textContent = i18n.t('speedOutput', { speed: state.speed.toFixed(2) });
    }
    speedInput.addEventListener('input', sync);
    sync();
  })();

  function updateKinematicsReadout(rp, assembled) {
    const pickup = pickupPerTurnCm(GEAR_RATIO, rp);
    const velocity = Math.round((LINE.velocity || 0) * 100);
    const dir = velocity > 0 ? ` ${i18n.t('dirIn')}` : velocity < 0 ? ` ${i18n.t('dirOut')}` : '';
    const lineStr = i18n.t('pickupReadout', { pickup: pickup.toFixed(1), speed: Math.abs(velocity), dir });
    const handleTurns = state.angle / (Math.PI * 2);
    const gearStr = i18n.t('drivetrainReadout', {
      handle: handleTurns.toFixed(1),
      rotor: (handleTurns * GEAR_RATIO).toFixed(1),
      spool: Math.abs(osc.position.x * 10).toFixed(1),
    });
    if (pickupReadout.textContent !== lineStr) pickupReadout.textContent = lineStr;
    if (drivetrainReadout.textContent !== gearStr) drivetrainReadout.textContent = gearStr;
    const stepUnavailable = String(!assembled || state.strip >= 0 || state.castRun || stepRemaining > 0);
    if (stepButton.getAttribute('aria-disabled') !== stepUnavailable) stepButton.setAttribute('aria-disabled', stepUnavailable);
    const label = stepRemaining > 0 ? i18n.t('btnStepTurning') : i18n.t('btnStep');
    if (stepButton.textContent !== label) stepButton.textContent = label;
  }

  document.getElementById('btn-pins').setAttribute('aria-pressed', String(state.pins));
  document.getElementById('btn-pins').addEventListener('click', (e) => {
    state.pins = !state.pins;
    e.currentTarget.setAttribute('aria-pressed', String(state.pins));
    syncPins();
  });

  explodeInput.addEventListener('input', (e) => {
    if (state.strip >= 0) return;
    if (+e.target.value > 0) {
      setSpin(false);
      stopDemoReel();
      cancelStep();
      stopCast();
      cancelDragRun();
      state.manualAngle = 0;
    }
    if (state.bailTarget) setBail(false);
    state.explode = e.target.value / 100;
    applyExplode();
    syncStudioFloor();
    syncPins();
    if (!state.selected) {
      computeHome(pickables);
      goal.target.copy(home.target);
      goal.r = home.r;
      goal.theta = nearestAngle(home.theta - 0.74 * state.explode, cur.theta);
      goal.phi = home.phi - 0.38 * state.explode;
    }
  });

  // Keyboard shortcuts (Trend 13: accessible keyboard-only navigation)
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const key = e.key.toLowerCase();
    if (key === '1') setCamPreset('hero');
    else if (key === '2') setCamPreset('spool');
    else if (key === '3') setCamPreset('mq');
    else if (key === '4') setCamPreset('cutaway');
    else if (key === '5' && state.demo) setCamPreset('fight');
    else if (key === '6' && state.demo) setCamPreset('rod');
    else if (key === '7' && state.demo) setCamPreset('fish');
    else if (key === ' ') {
      e.preventDefault();
      if (state.demo) {
        if (!e.repeat) startDemoReel();
      } else {
        setSpin(!state.spin);
      }
    }
    else if ((key === 'w' || key === 'arrowup') && state.demo && !CHALLENGE.outcome) {
      if (e.target !== rpTrackEl) {
        e.preventDefault();
        ROD_PITCH.pumping = false;
        syncPumpButtons();
        ROD_PITCH.keyUp = true;
      }
    }
    else if ((key === 's' || key === 'arrowdown') && state.demo && !CHALLENGE.outcome) {
      if (e.target !== rpTrackEl) {
        e.preventDefault();
        ROD_PITCH.pumping = false;
        syncPumpButtons();
        ROD_PITCH.keyDown = true;
      }
    }
    else if (key === 'x') setXray(!state.xray);
    else if (key === 'd') { const on = !state.demo; setDemo(on); if (!on) goHome(pickables); }
    else if (key === 'b' && isAssembled() && !state.demo) { setBail(!state.bailTarget); if (state.bailTarget) { setSpin(false); stopDemoReel(); } }
    else if (key === 't') applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
    else if (key === 'l') applyLanguage(i18n.getLang() === 'fr' ? 'en' : 'fr', true);
    else if (key === 'r' || key === 'escape') {
      if (key === 'escape' && fightOverlayEl && !fightOverlayEl.hidden) {
        overlayDismissed = true;
        renderFightOverlay();
      } else if (badgesPop && !badgesPop.hidden) {
        badgesPop.hidden = true;
        if (badgesBtn) badgesBtn.setAttribute('aria-expanded', 'false');
      } else {
        setCamPreset('hero');
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if ((e.key === ' ' || e.key === 'Enter') && state.demo) stopDemoReel();
    if (key === 'w' || key === 'arrowup') ROD_PITCH.keyUp = false;
    if (key === 's' || key === 'arrowdown') ROD_PITCH.keyDown = false;
  });

  function applyExplode() {
    let t = state.explode;
    t = t * t * (3 - 2 * t);
    ORDER.forEach((id) => {
      const p = P[id];
      const s = p.st * p.st * (3 - 2 * p.st);
      p.g.position.copy(p.base).addScaledVector(p.ex, t).addScaledVector(p.sx, s);
      p.g.position.x += p.dragShift || 0;
      p.out = Math.max(t, s);
    });
    axes.children.forEach((l) => { l.material.opacity = t * 0.55; });
    root.updateMatrixWorld(true);
  }

  function updateLine() {
    const rp = packRadius();
    const sec = sectionOf(LINE.m);
    const assembled = isAssembled();
    const hasLine = LINE.m > 0;
    pack.scale.set(1, rp, rp);
    pack.visible = hasLine;
    if (pack.material.transparent !== state.xray) {
      pack.material.transparent = state.xray;
      pack.material.opacity = state.xray ? 0.18 : 1;
      pack.material.depthWrite = !state.xray;
      pack.material.needsUpdate = true;
      pack.castShadow = !state.xray;
      pack.renderOrder = state.xray ? 1 : 0;
    }
    updateWrapMesh(rp);
    if (pack.userData.sec !== sec) {
      pack.userData.sec = sec;
      lineSw.style.background = '#' + BRAID[sec].toString(16).padStart(6, '0');
      lineSw.title = i18n.braidName(sec);
    }
    lineSw.hidden = !hasLine;
    const nextColour = (Math.floor(LINE.m / SECTION) + 1) * SECTION - LINE.m;
    const txt = !hasLine
      ? i18n.t('lineEmpty')
      : LINE.m >= LINE.cap
        ? i18n.t('lineFull', { cap: LINE.cap })
        : i18n.t('lineOnSpool', { m: LINE.m.toFixed(1), next: nextColour.toFixed(1) });
    if (lineText.textContent !== txt) lineText.textContent = txt;
    lineReset.hidden = hasLine && LINE.m < LINE.cap;
    lineEl.hidden = !assembled;
    lineGroup.visible = assembled && hasLine;
    updateKinematicsReadout(rp, assembled);
    if (!lineGroup.visible) return;

    const r = rotorSpin.rotation.x;
    const ox = osc.position.x;
    let n = 0;
    let tagStart;
    let tagSpanLimit = TAG_SPAN;
    let freeLineStartIdx = -1;
    let demoWideTags = false;
    const open = !state.bailCaptured;
    const tangentOffset = Math.acos(Math.min(1, rp / RY));
    const pt = (x, y, z) => LP[n++].set(x, y, z);

    // In Drag Demo, route the braid from the line roller through all 9 Emeraldas AIR 83ML rod guides
    // and from the flexed tip-top down to the hooked creature (clearing the Sea Bass's flank when turned away).
    const guides = state.demo ? rod.getGuideWaypoints() : null;
    const firstGuide = state.demo && guides && guides.length ? guides[0] : GUIDE;

    if (!open) {
      const a = r - tangentOffset;
      const touchX = LINE.velocity < 0 && wrapState.wrapTip ? wrapState.wrapTip.x + ox : RX;
      pt(touchX, rp * Math.cos(a), rp * Math.sin(a));
      const c = r + ROLLER_TILT;
      const cy = RY * Math.cos(r);
      const cz = RY * Math.sin(r);
      const cc = Math.cos(c);
      const sc = Math.sin(c);
      const gx = firstGuide.x - RX;
      const gy = (firstGuide.y - cy) * cc + (firstGuide.z - cz) * sc;
      const sx = touchX - RX;
      const sy = (LP[0].y - cy) * cc + (LP[0].z - cz) * sc;
      const aIn = Math.atan2(gy, gx) + Math.acos(Math.min(1, GROOVE / Math.hypot(gx, gy)));
      let aOut = Math.atan2(sy, sx) - Math.acos(Math.min(1, GROOVE / Math.hypot(sx, sy)));
      while (aOut < aIn) aOut += Math.PI * 2;
      for (let k = 0; k <= 10; k++) {
        const th = aOut + ((aIn - aOut) * k) / 10;
        const u = GROOVE * Math.sin(th);
        pt(RX + GROOVE * Math.cos(th), cy + u * cc, cz + u * sc);
      }
      const rollerExit = n - 1;
      tagStart = rollerExit;
      if (state.demo && guides && guides.length) {
        for (let gi = 0; gi < guides.length; gi++) {
          const gp = guides[gi];
          pt(gp.x, gp.y, gp.z);
        }
        const tipIdx = n - 1;
        freeLineStartIdx = tipIdx;
        const tipX = LP[tipIdx].x;
        const tipY = LP[tipIdx].y;
        const tipZ = LP[tipIdx].z;
        if (CHALLENGE.outcome === 'escaped') {
          // Snapped / loose braid dangling straight down in world space below the flexed tip-top!
          const sway = Math.sin(performance.now() * 0.0036);
          const looseSegs = 12;
          rootToWorldMirror(LP[tipIdx], rodTipWorldTmp);
          for (let k = 1; k <= looseSegs; k++) {
            const f = k / looseSegs;
            danglingWorldTmp.set(
              rodTipWorldTmp.x + f * 7.5 + sway * f * f * 2.2,
              rodTipWorldTmp.y - f * 17.5 - (1 - Math.cos(f * Math.PI * 0.5)) * 2.5,
              rodTipWorldTmp.z + Math.cos(performance.now() * 0.0028 + f * 3.0) * f * 1.4
            );
            worldMirrorToRoot(danglingWorldTmp, danglingLocalTmp);
            pt(danglingLocalTmp.x, danglingLocalTmp.y, danglingLocalTmp.z);
          }
          tagStart = tipIdx;
          tagSpanLimit = 0;
        } else {
          const fishPts = marine.getLineWaypoints();
          const firstFishWorld = fishPts[0] || marine.getAttachPoint(fishAttach);
          const activePull = DRAG.run ? DRAG.pull : (state.demoReeling && DRAG.fishDist > LANDED_DIST_M ? 0.8 : 0.15);
          const slackDip = Math.max(0.05, 0.85 / (1 + activePull * 2.0));
          // Transform world-space creature waypoints into pitched root local space so free braid stays exact!
          if (fishPts.length > 1) {
            const flankPt = worldMirrorToRoot(fishPts[0], fishLocalTmpA);
            const attachPt = worldMirrorToRoot(fishPts[1], fishLocalTmpB);
            const leadT = 0.80;
            const ax = tipX + (flankPt.x - tipX) * leadT;
            const ay = tipY + (flankPt.y - tipY) * leadT - slackDip * 4 * leadT * (1 - leadT);
            const az = tipZ + (flankPt.z - tipZ) * leadT;
            const segs = 14;
            for (let k = 1; k <= segs; k++) {
              const f = (k / segs) * leadT;
              pt(
                tipX + (flankPt.x - tipX) * f,
                tipY + (flankPt.y - tipY) * f - slackDip * 4 * f * (1 - f),
                tipZ + (flankPt.z - tipZ) * f
              );
            }
            const bendSegs = 10;
            for (let k = 1; k <= bendSegs; k++) {
              const u = k / bendSegs;
              const om = 1 - u;
              pt(
                om * om * ax + 2 * om * u * flankPt.x + u * u * attachPt.x,
                om * om * ay + 2 * om * u * flankPt.y + u * u * attachPt.y,
                om * om * az + 2 * om * u * flankPt.z + u * u * attachPt.z
              );
            }
          } else {
            const firstFishPt = worldMirrorToRoot(firstFishWorld, fishLocalTmpA);
            const segs = 18;
            for (let k = 1; k <= segs; k++) {
              const f = k / segs;
              pt(
                tipX + (firstFishPt.x - tipX) * f,
                tipY + (firstFishPt.y - tipY) * f - slackDip * 4 * f * (1 - f),
                tipZ + (firstFishPt.z - tipZ) * f
              );
            }
          }
          if (DRAG.view !== 'reel' && DRAG.view !== 'inside') {
            tagStart = tipIdx;
            tagSpanLimit = 260;
            demoWideTags = true;
          }
        }
      } else {
        pt(GUIDE.x, GUIDE.y, GUIDE.z);
      }
    } else {
      const lipX = LIP_X + ox;
      const lipRadius = LIP_RADIUS;
      const phi = wrapState.wrapTip
        ? wrapState.wrapTip.angle - tangentOffset + P.spool.g.rotation.x
        : Math.atan2(firstGuide.z, firstGuide.y) - (state.castPhase || 0);
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      pt((wrapState.wrapTip ? wrapState.wrapTip.x : WRAP_TIP_X) + ox, rp * cp, rp * sp);
      pt(lipX - 0.23, lipRadius * cp, lipRadius * sp);
      pt(lipX, lipRadius * cp, lipRadius * sp);
      tagStart = n - 1;
      const isCastingNow = state.castRun || TUNA_CAST.active;
      const sag = isCastingNow ? 0 : 3.2 * state.slack;
      const spiralSegs = TUNA_CAST.active && guides && guides.length ? 22 : 48;
      for (let k = 1; k <= spiralSegs; k++) {
        const f = Math.pow(k / spiralSegs, 1.6);
        const dx = (firstGuide.x - lipX) * f;
        const angle = phi + (isCastingNow ? 0.48 * dx : 0);
        const radius = lipRadius * (1 - f) * Math.exp(-dx / (isCastingNow ? 9 : 5));
        pt(lipX + dx, firstGuide.y * f + radius * Math.cos(angle) - sag * 4 * f * (1 - f), firstGuide.z * f + radius * Math.sin(angle));
      }
      if (TUNA_CAST.active && state.demo && guides && guides.length) {
        for (let gi = 1; gi < guides.length; gi++) {
          const gp = guides[gi];
          pt(gp.x, gp.y, gp.z);
        }
        const tipIdx = n - 1;
        freeLineStartIdx = tipIdx;
        const tipX = LP[tipIdx].x;
        const tipY = LP[tipIdx].y;
        const tipZ = LP[tipIdx].z;
        const castPts = marine.getLineWaypoints();
        const lureWorld = castPts[0] || marine.getAttachPoint(fishAttach);
        const lurePt = worldMirrorToRoot(lureWorld, fishLocalTmpA);
        const segs = 16;
        const arcLift = 3.2 * Math.sin(Math.min(1, TUNA_CAST.elapsed / Math.max(0.1, TUNA_CAST.duration)) * Math.PI);
        for (let k = 1; k <= segs; k++) {
          const f = k / segs;
          pt(
            tipX + (lurePt.x - tipX) * f,
            tipY + (lurePt.y - tipY) * f + arcLift * 4 * f * (1 - f),
            tipZ + (lurePt.z - tipZ) * f
          );
        }
      }
    }

    drawLine(LP, n, freeLineStartIdx);
    let len = 0;
    for (let k = tagStart; k + 1 < n && len < tagSpanLimit; k++) len += LP[k].distanceTo(LP[k + 1]);
    len = Math.min(tagSpanLimit, len);
    const tagSizeBoost = demoWideTags ? Math.max(1, Math.min(4.2, cur.r / 95)) : 1;
    for (let k = 0; k < TAGS; k++) {
      const tg = tags[k];
      const f = (((k + LINE.phase) % TAGS) + TAGS) % TAGS / TAGS;
      tg.visible = (!open || state.castRun) && !(state.demo && CHALLENGE.outcome === 'escaped') && len > 0.1;
      if (!tg.visible) continue;
      let left = (1 - f) * len;
      let j = tagStart;
      let span = LP[j].distanceTo(LP[j + 1]);
      while (left > span && j + 2 < n) {
        left -= span;
        j++;
        span = LP[j].distanceTo(LP[j + 1]);
      }
      tg.position.copy(LP[j]).lerp(LP[j + 1], span > 0 ? left / span : 0);
      vOut.subVectors(LP[j + 1], LP[j]).normalize();
      tg.quaternion.setFromUnitVectors(yAxis, LINE.velocity < 0 ? vOut : vOut.negate());
      const sc = Math.max(0.001, Math.min(1, f * TAGS * 0.8, (1 - f) * TAGS * 0.8)) * tagSizeBoost;
      tg.scale.setScalar(sc);
    }
  }

  function pose() {
    const a = state.angle;
    const b = a * OSC_RATIO;
    handleSpin.rotation.z = HANDLE_REST - a;
    rotorSpin.rotation.x = ROTOR_REST + a * GEAR_RATIO;
    oscSpin.rotation.z = b + Math.PI / 2;
    osc.position.x = (Math.cos(b) - 1) * STROKE;
  }

  let resizeQueued = false;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => resizeSoon());
  function resizeSoon() {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => { resizeQueued = false; resize(); invalidatePins(); });
  }
  window.addEventListener('resize', () => {
    resize();
    invalidatePins();
    if (!state.selected && !state.demo) {
      computeHome(pickables);
      goal.r = home.r;
      goal.target.copy(home.target);
    }
  });

  /* ------------------------------------------------------------------ loop */
  function simulateStep(dt, manualAngle) {
    const slackTo = state.bail > 0.5 ? 1 : 0;
    if (state.slack !== slackTo) {
      state.slack = reduceMotion
        ? slackTo
        : Math.max(0, Math.min(1, state.slack + (Math.sign(slackTo - state.slack) * dt) / (slackTo ? 0.9 : 0.25)));
    }
    if (state.bail !== state.bailTarget) {
      state.bail = reduceMotion
        ? state.bailTarget
        : Math.max(0, Math.min(1, state.bail + (Math.sign(state.bailTarget - state.bail) * dt) / 0.35));
      if (state.bail === state.bailTarget) {
        state.bailCaptured = state.bail === 0;
        bailSound(state.bailTarget === 1);
      }
      const eb = state.bail * state.bail * (3 - 2 * state.bail);
      bailPivot.rotation.y = eb * BAIL_OPEN;
      root.updateMatrixWorld(true);
    }
    let da = (manualAngle || 0) + takeStepAngle(dt);
    if (state.demo && state.demoReeling && !crank) {
      const reelSpeed = Math.max(1.8, state.speed) * (ROD_PITCH.retrieveMult || 1.0);
      da += dt * Math.PI * 2 * reelSpeed;
    } else if (state.spin && !crank) {
      da += dt * Math.PI * 2 * state.speed;
    }
    advance(da, dt);
  }

  let last = performance.now();
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    if (document.hidden) {
      stopDemoReel();
      clearRodPitchInputs();
    }
  });

  // Render on demand: the scene redraws while something moves, for 1.5 s after any input, and at
  // least once a second as a safety net. An idle reel no longer costs a full shadowed frame at 60 Hz.
  let lastInput = performance.now();
  let lastDraw = 0;
  const wake = () => { lastInput = performance.now(); };
  ['pointerdown', 'pointermove', 'wheel', 'keydown', 'input', 'click', 'touchstart'].forEach((ev) => {
    window.addEventListener(ev, wake, { capture: true, passive: true });
  });
  window.addEventListener('resize', wake);
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', wake);
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
    last = now;
    const elapsed = now / 1000;
    const manualReeling = state.manualAngle > 0 || stepRemaining > 0;
    const fixed = consumeFixedSteps(GAME_FEEL, dt);

    // Fixed-rate 60 Hz deterministic simulation ticks (respecting hit-stop freeze on impacts)
    if (fixed.steps > 0) {
      const stepDt = fixed.stepDt;
      const manualPerStep = state.manualAngle / fixed.steps;
      for (let s = 0; s < fixed.steps; s++) {
        if (state.demo && !CHALLENGE.outcome) {
          const pitchKeyDir = (ROD_PITCH.keyUp || ROD_PITCH.btnUp ? 1 : 0) - (ROD_PITCH.keyDown || ROD_PITCH.btnDown ? 1 : 0);
          if (pitchKeyDir !== 0) {
            setRodPitchTarget(ROD_PITCH.targetDeg + pitchKeyDir * 56 * stepDt, false);
          }
          stepRodPitch(ROD_PITCH, ROD_PITCH.targetDeg, stepDt, ROD_PITCH);
          applyRootPitch(ROD_PITCH.deg);
        } else if (state.demo) {
          ROD_PITCH.vel = 0;
          ROD_PITCH.retrieveMult = 1.0;
        }
        if (!(state.demo && CHALLENGE.outcome)) {
          // Two 120 Hz substeps per 60 Hz fixed tick for smooth high-speed spool & drag integration
          simulateStep(stepDt * 0.5, manualPerStep * 0.5);
          simulateStep(stepDt * 0.5, manualPerStep * 0.5);
        }
      }
      state.manualAngle = 0;
    }

    if (!DRAG.run && SND.drag) stopDrag();
    if (state.demo) {
      const currentLimit = dragLimit(DRAG.kg, LINE.rFull, packRadius(), DRAG.omega > 0);
      const reelLoad = speciesReelLoad(DRAG.fish);
      const isEscaped = CHALLENGE.outcome === 'escaped';
      const isWon = CHALLENGE.outcome === 'won';
      const isReelingNow = state.demoReeling || state.spin || manualReeling;
      const simDt = fixed.simDt;

      // Advance Offshore Tuna Casting ballistic popper cast -> water splash -> topwater blowup strike!
      let castProg = 0;
      if (TUNA_CAST.active) {
        TUNA_CAST.elapsed += dt;
        castProg = Math.min(1, TUNA_CAST.elapsed / Math.max(0.05, TUNA_CAST.duration));
        const flightFrac = Math.min(1, castProg / 0.56);
        const desiredPaid = TUNA_CAST.targetDistM * flightFrac;
        const payDelta = Math.max(0, desiredPaid - TUNA_CAST.paidM);
        if (payDelta > 0 && LINE.m > 0.5) {
          const radius = packRadius();
          const moved = applyLineMotion(0, Math.min(payDelta, Math.max(0, LINE.m - 10)), Math.max(0.008, dt));
          TUNA_CAST.paidM += moved.paid;
          state.castPhase += (moved.paid * 200) / Math.max(1, radius + packRadius());
        }
        if (castProg >= 0.54 && !TUNA_CAST.splashPlayed) {
          TUNA_CAST.splashPlayed = true;
          playSurgeSplash(0.85);
          addCameraTrauma(GAME_FEEL, 0.22, reduceMotion);
        }
        if (castProg >= 0.82 && !TUNA_CAST.strikePlayed) {
          TUNA_CAST.strikePlayed = true;
          playSurgeSplash(1.4);
          addCameraTrauma(GAME_FEEL, 0.52, reduceMotion);
          triggerHitStop(GAME_FEEL, 0.055, reduceMotion);
        }
        if (castProg >= 1.0) {
          TUNA_CAST.active = false;
          setBail(false);
          beginImmediateFightRun();
        }
      }

      // Pump & Wind kinematics run on deterministic fixed simDt
      const pumpStep = !CHALLENGE.outcome && !TUNA_CAST.active && simDt > 0
        ? computePumpStep({
            pitchDeg: ROD_PITCH.deg,
            pitchVelDegS: ROD_PITCH.vel,
            reeling: isReelingNow,
            running: DRAG.run,
            fishDistM: DRAG.fishDist,
            dt: simDt,
          })
        : { liftGainM: 0, retrieveMultiplier: 1.0, pumpLoadKgf: 0 };
      ROD_PITCH.retrieveMult = pumpStep.retrieveMultiplier;

      if (!CHALLENGE.outcome && !TUNA_CAST.active && !DRAG.run && pumpStep.liftGainM > 0) {
        if (!CHALLENGE.active) {
          CHALLENGE.active = true;
          CHALLENGE.phase = 'rest';
          CHALLENGE.phaseTimer = 1.6;
          CHALLENGE.maxDistM = Math.max(CHALLENGE.maxDistM, DRAG.fishDist);
        }
        DRAG.fishDist = stepFightDistance(DRAG.fishDist, 0, pumpStep.liftGainM);
        if (DRAG.fishDist <= LANDED_DIST_M) {
          handleFightWin();
        }
      }

      const isCirclingTuna = isTunaSpecies(DRAG.fish) && CHALLENGE.phase === 'circling' && !isEscaped && !isWon;
      const circlingPulse = isCirclingTuna
        ? (FISH[DRAG.fish]?.circlePullKgf || 6.0) * (0.64 + 0.36 * Math.sin(CHALLENGE.tunaCirclePhase))
        : 0;

      const fightPull = isEscaped
        ? 0
        : isWon
          ? 0.06
          : TUNA_CAST.active
            ? (castProg >= 0.82 ? speciesReelLoad(DRAG.fish) * 0.65 : 0.12)
            : DRAG.run
              ? DRAG.pull + pumpStep.pumpLoadKgf * 0.4
              : isCirclingTuna
                ? circlingPulse + (state.demoReeling ? reelLoad * 0.45 : 0) + pumpStep.pumpLoadKgf * 0.55
                : (state.demoReeling && DRAG.fishDist > LANDED_DIST_M
                  ? reelLoad + 0.14 * Math.sin(elapsed * 6.5) + pumpStep.pumpLoadKgf * 0.5
                  : (DRAG.fishDist > LANDED_DIST_M ? 0.08 + pumpStep.pumpLoadKgf : 0));

      // Dramatic GTA-style slow-mo time dilation during the first 2.2 s of the fish escape animation!
      const challengeDt = isEscaped
        ? dt * (CHALLENGE.escapeElapsed < 2.2 ? 0.34 : 0.68)
        : TUNA_CAST.active ? 0 : simDt;

      const chStep = challengeDt > 0
        ? stepFightChallenge(CHALLENGE, {
            species: DRAG.fish,
            pullKgf: DRAG.run ? DRAG.pull : fightPull,
            dragLimitKgf: currentLimit,
            slipSpeedMs: DRAG.v,
            fishDistM: DRAG.fishDist,
            lineLeftM: LINE.m,
            reeling: isReelingNow,
            running: DRAG.run,
            rodPitchDeg: ROD_PITCH.deg,
            rodPitchVelDegS: ROD_PITCH.vel,
          }, challengeDt)
        : { triggerNextSurge: false, justWon: false, justEscaped: false, justCompletedPump: false, justEnteredTelegraph: false };

      if (chStep.justCompletedPump && !CHALLENGE.outcome) {
        playPumpCue(CHALLENGE.pumpCount);
        triggerPumpCallout(GAME_FEEL, CHALLENGE.pumpCount);
        addCameraTrauma(GAME_FEEL, 0.15, reduceMotion);
      }
      if (chStep.justEnteredTelegraph && !CHALLENGE.outcome) {
        playTelegraphCue();
        addCameraTrauma(GAME_FEEL, 0.16, reduceMotion);
      }
      if (CHALLENGE.stress >= 60 && CHALLENGE.stressRate > 0 && !CHALLENGE.outcome) {
        playWarningTick(CHALLENGE.stress);
      }
      if (chStep.justEscaped) {
        handleFightEscape();
      } else if (chStep.justWon) {
        handleFightWin();
      } else if (chStep.triggerNextSurge && !CHALLENGE.outcome) {
        launchSurgeFromCurrentPosition();
        if (!cameraUserFree && DRAG.view === 'fight' && isTunaSpecies(DRAG.fish)) {
          applyMarineFraming('fight', false);
        }
      }

      const nowEscaped = CHALLENGE.outcome === 'escaped';
      const marineDt = fixed.frozen ? 0 : (nowEscaped ? dt * (CHALLENGE.escapeElapsed < 2.2 ? 0.34 : 0.68) : dt);

      stepGameFeelVisuals(GAME_FEEL, {
        dt,
        slipSpeedMs: nowEscaped ? 0 : DRAG.v,
        pullKgf: nowEscaped ? 0 : fightPull,
        running: !nowEscaped && DRAG.run,
        reduceMotion,
      });

      getWorldRodTip(rodTipWorldTmp);
      marine.update({
        dt: marineDt,
        elapsed,
        pullKgf: nowEscaped ? 0 : fightPull,
        dragLimitKgf: currentLimit,
        slipSpeedMs: nowEscaped ? 0 : DRAG.v,
        fishDistM: DRAG.fishDist,
        startDistM: DRAG.startDist,
        reeling: !nowEscaped && state.demoReeling,
        running: !nowEscaped && DRAG.run,
        escaped: nowEscaped,
        escapeElapsed: CHALLENGE.escapeElapsed,
        rodTipPos: rodTipWorldTmp,
        castingPopper: TUNA_CAST.active,
        castProgress: castProg,
        castDistM: TUNA_CAST.targetDistM,
        tunaMode: CHALLENGE.tunaMode,
        tunaDepthM: CHALLENGE.tunaDepthM,
        tunaCirclePhase: CHALLENGE.tunaCirclePhase,
      });
      marine.getCreaturePosition(fishPosTmp);
      rod.update({
        dt: fixed.frozen ? 0 : dt,
        elapsed,
        pullKgf: nowEscaped ? 0 : fightPull,
        slipSpeedMs: nowEscaped ? 0 : DRAG.v,
        fishPos: fishPosTmp,
        rodPitchDeg: ROD_PITCH.deg,
      });

      syncRodPitchHud();
      syncPumpCallout();
      syncFightHudAndDanger();

      if (DRAG.view === 'fish' && !cameraUserPanned && !drag && pointers.size === 0) {
        applyMarineFraming('fish', true);
      } else if (DRAG.view === 'rod' && !cameraUserFree && !drag && pointers.size === 0 && Math.abs(ROD_PITCH.vel) > 0.35) {
        applyMarineFraming('rod', false);
      } else if (DRAG.view === 'fight' && !cameraUserFree && !drag && pointers.size === 0 && !nowEscaped) {
        // Keep Fight view camera rock-steady so you watch the fish bolt across the water!
        // Only widen gently if the fish approaches the right edge of the visible canvas (accounting for side panel offset).
        fishWorldTmp.set(fishPosTmp.x, fishPosTmp.y, -fishPosTmp.z).project(camera);
        const screenX = (fishWorldTmp.x * 0.5 + 0.5) * view.w;
        const visibleRightPx = Math.max(200, view.w - 2 * view.offX);
        if (screenX > visibleRightPx - 85 || screenX < 36) {
          applyMarineFraming('fight', false);
        }
      }
      const bendChanged = Math.abs(Math.round(rod.getBendAngleDeg()) - lastDisplayedBend) >= 1;
      const stressActive = CHALLENGE.stress > 0.2 || CHALLENGE.stressRate !== 0;
      const pitchMoving = Math.abs(ROD_PITCH.vel) > 0.3;
      if ((DRAG.run || DRAG.v || state.demoReeling || bendChanged || stressActive || pitchMoving || CHALLENGE.active) && now - DRAG.lastDraw > 40) {
        DRAG.lastDraw = now;
        updateDragReadouts();
        if (DRAG.run || DRAG.v) drawDragChart();
      }
    }
    castButton.disabled = !isAssembled() || state.strip >= 0 || (!state.castRun && LINE.m < 1e-8);

    let moving = false;
    ORDER.forEach((id) => {
      const p = P[id];
      const tg = p.stTarget || 0;
      if (p.st !== tg) {
        p.st = reduceMotion ? tg : Math.max(0, Math.min(1, p.st + (Math.sign(tg - p.st) * dt) / 0.8));
        moving = true;
      }
    });
    if (moving) { applyExplode(); syncPins(); }

    updateLine();
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 7);
    cur.target.lerp(goal.target, k);
    cur.r += (goal.r - cur.r) * k;
    cur.theta += (goal.theta - cur.theta) * k;
    cur.phi += (goal.phi - cur.phi) * k;
    const camMoving = Math.abs(goal.r - cur.r) > 1e-4 * Math.max(1, goal.r)
      || Math.abs(goal.theta - cur.theta) > 1e-5 || Math.abs(goal.phi - cur.phi) > 1e-5
      || cur.target.distanceToSquared(goal.target) > 1e-8;
    const busy = state.demo || state.spin || manualReeling || state.castRun || moving || camMoving
      || state.bail !== state.bailTarget || state.slack !== (state.bail > 0.5 ? 1 : 0)
      || now - lastInput < 1500 || now - lastDraw > 1000;
    if (busy) {
      applyCamera(state.demo ? GAME_FEEL : null);
      renderer.render(scene, camera);
      updatePins(moving);
      updateScale();
      lastDraw = now;
    }
    soundIdle(now);
    requestAnimationFrame(frame);
  }

  pose();
  applyDrag();
  applyExplode();
  rod.setVisible(false);
  marine.setVisible(false);
  applyTheme(currentTheme, false);
  applyLanguage(i18n.getLang(), false);
  syncStudioFloor();
  syncDockVisibility();
  syncPlaygroundUI();
  renderDetail();
  syncPins();
  paint();
  resize();
  goHome(pickables, true);
  applyCamera();
  if (!hasExplicitReel) {
    openReelSelector(false);
  } else if (autoStartDemo) {
    setDemo(true);
  }
  requestAnimationFrame(frame);

  window.__reel = {
    activeReelId,
    reelMeta,
    openReelSelector,
    closeReelSelector,
    chooseReel,
    TUNA_CAST,
    select,
    state,
    setXray,
    snap,
    pose,
    parts: P,
    three: T,
    setStrip,
    setBail,
    advance,
    LINE,
    bailPivot,
    root,
    updateLine,
    pieces,
    camera,
    lineGroup,
    DRAG,
    CHALLENGE,
    ROD_PITCH,
    GAME_FEEL,
    setRodPitchTarget,
    startRodPump,
    stopRodPump,
    dragStep,
    setDemo,
    setDragView,
    setCamPreset,
    applyTheme,
    applyLanguage,
    i18n,
    applyDrag,
    startRun,
    startDemoReel,
    stopDemoReel,
    rod,
    marine,
    playground,
    SND,
    setSound,
    makeSounds,
    dragMix,
    simulateStep,
    resetLine,
    packRadius,
    stats() {
      const matSet = new Set();
      let meshCount = 0;
      ORDER.forEach((id) => {
        meshCount += P[id].meshes.length;
        P[id].materials.forEach((m) => matSet.add(m));
      });
      return { parts: ORDER.length, meshes: meshCount, materials: matSet.size, occPending };
    },
    view(th, ph, rr, at) {
      goal.theta = th;
      goal.phi = ph;
      if (rr) goal.r = rr;
      if (at) goal.target.fromArray(at);
      snap();
      applyCamera();
    },
  };
}
