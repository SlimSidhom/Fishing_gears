import * as T from '../vendor/three.module.min.js';
import { advanceDrag, dragLimit } from './physics/reel-physics.js';
import {
  WRAP_EPSILON,
  castReleaseStep,
  clearWrapState,
  createWrapState,
  packRadius as calcPackRadius,
  pickupPerTurnCm,
  recordWraps as recordWrapPoints,
  sectionOf as calcSectionOf,
  shouldTripBail,
  stepLineInventory,
} from './physics/kinematics.js';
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
  DRAG_SHIFT,
  FISH,
  GROUPS,
  REEL_SPEC,
  STRIP_STEPS,
  buildEmeraldasAir,
  fishPull,
} from './reels/emeraldas-air.js';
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
const stepButton = document.getElementById('btn-step');
const pickupReadout = document.getElementById('pickup-readout');
const drivetrainReadout = document.getElementById('drivetrain-readout');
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

  const reel = buildEmeraldasAir(scene);
  const {
    root,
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
    if (themeLabel) themeLabel.textContent = currentTheme === 'dark' ? 'Night Sea' : 'Day Chart';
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
    const pg = new T.CylinderGeometry(1, 1, 1.4, 128, 1, true);
    pg.rotateZ(-Math.PI / 2);
    pg.translate(4.55, 0, 0);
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

  function piece(k, a, b, m) {
    const p = pieces[k];
    const c = BRAID[sectionOf(m)];
    p.visible = true;
    placeSeg(p, a, b, 0.035);
    p.material.color.setHex(c);
    p.material.emissive.setHex(c).multiplyScalar(0.18);
  }

  function drawLine(pts) {
    let used = 0;
    const next = (Math.floor(LINE.m / SECTION) + 1) * SECTION;
    const edgeCm = (next - LINE.m) * 100;
    let acc = 0;
    for (let k = 0; k < pts.length - 1; k++) {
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
  function clipped(id) { return id === 'pinion' || !P[id] || !P[id].internal; }

  const clippedMats = new Set();
  scene.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (o.userData.part && !clipped(o.userData.part)) return;
    if (clippedMats.has(o.material)) return;
    clippedMats.add(o.material);
    o.material.clippingPlanes = cutPlanes;
    o.material.clipShadows = true;
  });

  // Attach underwater Drag Demo marine life AFTER clipping-plane traversal so the fish/water are never sliced.
  const marine = createMarineLife(root);

  /* --------------------------------------------------------------- state */
  const state = {
    selected: null,
    hover: null,
    xray: false,
    spin: false,
    pins: true,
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

  const DRAG = {
    kg: 1.0,
    fish: 'bigsquid',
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
    toastEl.innerHTML =
      `<span class="toast-ico" aria-hidden="true">${esc(badge.icon)}</span>` +
      `<div class="toast-copy"><span class="toast-kicker">Badge Unlocked</span>` +
      `<strong class="toast-title">${esc(badge.title)}</strong>` +
      `<span class="toast-desc">${esc(badge.desc)}</span></div>`;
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
    if (popPartsTextEl) popPartsTextEl.textContent = `${pg.discoveredCount} / ${pg.totalParts} parts discovered`;
    if (popPartsPctEl) popPartsPctEl.textContent = `${pct}%`;
    if (popPartsBarEl) popPartsBarEl.style.width = `${pct}%`;
    if (badgeGridEl) {
      pg.badges.forEach((b) => {
        const card = badgeGridEl.querySelector(`[data-badge="${b.id}"]`);
        if (card) {
          card.classList.toggle('is-unlocked', b.unlocked);
          card.setAttribute('data-unlocked', String(b.unlocked));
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
    const fishBtn = dockEl.querySelector('[data-cam="fish"]');
    if (fightBtn) fightBtn.hidden = !state.demo;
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
    if (preset === 'fight' || preset === 'fish') {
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
  const { SND, soundCtx, makeSounds, bailSound, dragSound, stopDrag, setSound, soundIdle, dragMix } = audio;
  document.getElementById('btn-sound').setAttribute('aria-pressed', String(SND.on));
  document.getElementById('btn-sound').addEventListener('click', () => setSound(!SND.on));

  function applyDrag() {
    const c = DRAG.kg / 10;
    ORDER.forEach((id) => { P[id].dragShift = (DRAG_SHIFT[id] || 0) * c; });
    ['felt1', 'felt2', 'felt3'].forEach((id) => { P[id].meshes[0].scale.x = 1 - 0.3 * c; });
    P.dragKnob.g.rotation.x = (-(DRAG.kg - 1) / 10) * 3 * Math.PI * 2;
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
        mat.emissive.setHex(hex);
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
      html = '<p class="kicker">Strip-down</p><h2>Explore the assemblies</h2>' +
        '<p class="lead">Step through a simplified teaching teardown. Pick a part in any step to see how it works.</p>' +
        '<p>Use <a href="https://www.sl-planets.co.jp/download/00061323.pdf" target="_blank" rel="noopener noreferrer">Daiwa’s exploded diagram</a> to identify actual replacement parts.</p>';
    } else {
      const st = STRIP_STEPS[k - 1];
      html = `<p class="kicker">Strip-down &middot; Step ${k} of ${n}</p><h2>${esc(st.t)}</h2><p class="lead">${esc(st.d)}</p>` +
        '<ul class="removed">' + st.p.map((id) => `<li><button type="button" class="chip" data-id="${id}"><span class="n">${ORDER.indexOf(id) + 1}</span>${esc(INFO[id].name)}</button></li>`).join('') + '</ul>';
    }
    html += '<div class="stepnav">' +
      `<button class="btn" type="button" data-step="-1"${k === 0 ? ' disabled' : ''}>Back</button>` +
      `<button class="btn" type="button" data-step="1"${k === n ? ' disabled' : ''} aria-pressed="true">${k === 0 ? 'Start' : 'Next'}</button>` +
      `<button class="btn" type="button" data-step="exit">${k === n ? 'Reassemble' : 'Exit'}</button></div>`;
    if (state.selected) {
      const d = INFO[state.selected];
      html += `<p class="sel"><b>${esc(d.name)}.</b> ${esc(d.text)}</p>`;
    }
    return html;
  }

  function dragCard() {
    let html = '<p class="kicker">Drag demo &middot; Live Fight</p><h2>Set the drag, fight the catch</h2>' +
      '<p class="lead">Pick a species, tune your ATD drag, and watch the squid or sea bass surge against the braid while the spool slips and clicks.</p>' +
      `<div class="dg-set"><label for="drag-kg">Drag</label><input id="drag-kg" type="range" min="0.2" max="10" step="0.1" value="${DRAG.kg}" aria-describedby="dg-fill-hint"><output id="drag-out" for="drag-kg"></output></div>` +
      '<p class="dg-hint" id="dg-fill-hint">Setting = force at full spool. As the spool empties, it takes more pull to reach the same torque.</p>' +
      '<label class="dg-fill">Starting fill<select id="dg-fill">' + [
        ['current', `As opened · ${DRAG.entryFill.toFixed(1)} m`], ['30', '30 m'], ['150', '150 m'], ['200', '200 m'],
      ].map((fill) => `<option value="${fill[0]}"${DRAG.fillChoice === fill[0] ? ' selected' : ''}>${fill[1]}</option>`).join('') +
      '</select></label>' +
      '<div class="dg-fish" role="group" aria-label="Fish">' + Object.keys(FISH).map((k) =>
        `<button type="button" class="btn" data-fish="${k}" aria-pressed="${k === DRAG.fish}">${esc(FISH[k].name)}</button>`
      ).join('') + '</div>' +
      '<div class="dg-actions"><button type="button" class="btn" data-dg="go">Fish pulls</button>' +
      `<button type="button" class="btn" data-dg="wind" aria-pressed="${state.spin}">Wind handle</button>` +
      `<button type="button" class="btn" data-dg="sound" aria-pressed="${SND.on}">Sound</button>` +
      `<button type="button" class="btn" data-dg="look" aria-pressed="${DRAG.look}">Look inside</button></div>` +
      '<div class="dg-views" role="group" aria-label="Fight camera">' +
      `<button type="button" class="btn" data-dg-view="fight" aria-pressed="${DRAG.view === 'fight'}">Fight view</button>` +
      `<button type="button" class="btn" data-dg-view="fish" aria-pressed="${DRAG.view === 'fish'}">Watch fish</button>` +
      `<button type="button" class="btn" data-dg-view="reel" aria-pressed="${DRAG.view === 'reel'}">Reel view</button>` +
      `<button type="button" class="btn" data-dg-view="inside" aria-pressed="${DRAG.view === 'inside'}">Washers</button></div>` +
      '<div class="dg-meter" id="dg-meter" data-level="calm">' +
      '<div class="dg-meter-head"><span class="dg-meter-label" id="dg-meter-label">Ready</span><span class="dg-meter-pct" id="dg-meter-pct">0%</span></div>' +
      '<div class="dg-meter-track"><div class="dg-meter-bar" id="dg-meter-bar" data-level="calm" style="width:0%"></div></div></div>' +
      '<div class="dg-verdict" id="dg-verdict" hidden></div>' +
      '<div class="dg-read"><div><span id="dg-pull-l">Pull</span><b id="dg-pull">–</b></div><div><span>Spool</span><b id="dg-status" class="st">Holding</b></div><div><span id="dg-net-l">Net line out</span><b id="dg-out">0.0 m</b></div></div>' +
      '<p class="dg-hint" id="dg-gross" hidden></p>' +
      '<figure class="dg-chart"><canvas id="dg-canvas" role="img" aria-label="Fish pull and drag threshold. Press Fish pulls to start."></canvas><div class="dg-tip" id="dg-tip" hidden></div>' +
      '<figcaption class="dg-legend"><span><i class="k-pull"></i>Fish pull</span><span><i class="k-drag"></i>Drag threshold</span><span><i class="k-slip"></i>Spool slipping</span></figcaption></figure>' +
      '<p class="dg-note">Fish pulls and drag response are illustrative. 1 kgf is about 9.81 N.</p>' +
      '<div class="stepnav two"><button class="btn" type="button" data-dg="reset">Reset start fill</button><button class="btn" type="button" data-dg="exit">Exit drag demo</button></div>';
    if (state.selected) {
      const d = INFO[state.selected];
      html += `<p class="sel"><b>${esc(d.name)}.</b> ${esc(d.text)}</p>`;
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
      detail.innerHTML = '<p class="kicker">Explore</p><h2>Pick a part</h2>' +
        `<p class="lead">Click any part of the reel or choose one below and the camera flies in. Slide Explode to pull all ${ORDER.length} parts apart like a parts diagram.</p>` +
        '<p>Scroll or pinch to zoom toward the pointer. Drag to orbit. Right-drag or two-finger drag to pan. Drag the handle or its knob to wind the reel by hand.</p>' +
        '<p>Use the bottom dock (or keys 1–4) for instant macro views, or jump into <b>Drag demo</b> to fight an animated 3D Squid or Sea Bass on the line.</p>';
    } else {
      const d = INFO[id];
      detail.innerHTML = `<p class="kicker">No. ${ORDER.indexOf(id) + 1} &middot; ${esc(GROUPS[d.group].label)}</p><h2>${esc(d.name)}</h2><p class="lead">${esc(d.text)}</p>` +
        '<dl class="facts">' + d.facts.map((f) => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join('') + '</dl>';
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
        html += `<li class="group">${esc(GROUPS[lastGroup].label)}</li>`;
      }
      html += `<li><button class="part" type="button" data-id="${id}" aria-current="false"><span class="n">${i + 1}</span><span class="name">${esc(INFO[id].name)}</span></button></li>`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pin';
      b.textContent = String(i + 1);
      b.dataset.id = id;
      b.setAttribute('aria-label', INFO[id].name);
      b.title = INFO[id].name;
      b.tabIndex = -1;
      pinsEl.appendChild(b);
      pinEls[id] = b;
    });
    list.innerHTML = html;
  })();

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
    ORDER.forEach((id) => {
      const p = P[id];
      pinEls[id].hidden = !state.pins || !p.g.visible || (p.internal && !state.xray && p.out < 0.35 && state.cut < 0.6);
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
      if (crank.back > 0.2) showTip('Anti-reverse: the handle only winds forward', e.clientX, e.clientY);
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
    if (state.castRun && state.bail === 1) return castStep(dt);
    return applyLineMotion(retrieveM, 0, dt);
  }

  function zoomAt(factor, clientX, clientY) {
    const hit = factor < 1 ? pickAt(clientX, clientY) : null;
    zoom(factor, hit ? hit.point : null);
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
      pan(dx / 2, dy / 2);
      if (drag) drag.multi = true;
    } else if (crank) {
      crankMove(e);
    } else if (drag && drag.pan) {
      pan(dx, dy);
    } else {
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
    if (!pickAt(e.clientX, e.clientY)) { select(null); goHome(pickables); setDockActive('hero'); }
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
      tip.textContent = INFO[id].name + (windable ? ' · drag to wind' : '');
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
    b.textContent = open ? 'Close bail' : 'Open bail';
  }

  document.getElementById('btn-bail').addEventListener('click', () => {
    if (!isAssembled()) return;
    setBail(!state.bailTarget);
    if (state.bailTarget) setSpin(false);
  });

  cutInput.addEventListener('input', (e) => {
    setCutAmount(e.target.value / 100);
  });

  lineReset.addEventListener('click', () => resetLine(LINE_START));

  function stopCast() {
    state.castRun = false;
    castButton.textContent = 'Cast 5 m';
  }

  function startCast() {
    if (!isAssembled() || state.strip >= 0 || LINE.m <= 0) return;
    setSpin(false);
    cancelStep();
    state.manualAngle = 0;
    setBail(true);
    state.castElapsed = 0;
    state.castLength = Math.min(5, LINE.m);
    state.castPhase = 0;
    state.castRun = true;
    castButton.textContent = 'Stop cast';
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
    const f = marine.getCameraFraming(mode);
    goal.target.set(f.target[0], f.target[1], f.target[2]);
    const neededR = f.span ? fitRadius(f.span) : f.r;
    goal.r = Math.max(4, Math.min(R_MAX, Math.max(f.r, neededR)));
    if (!trackOnly) {
      goal.theta = nearestAngle(f.theta, cur.theta);
      goal.phi = f.phi;
    }
  }

  function frameDemoReel() {
    frameParts(P, ['spool', 'rotor', 'roller', 'dragKnob'], 2.62, 1.38, 1.15);
  }

  function setDragView(viewMode) {
    DRAG.view = viewMode;
    const isInside = viewMode === 'inside';
    DRAG.look = isInside;
    setCutAmount(isInside ? 1 : 0);
    if (viewMode === 'fight' || viewMode === 'fish') {
      applyMarineFraming(viewMode);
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
  }

  function setLook(on) {
    setDragView(on ? 'inside' : 'fight');
  }

  function setDemo(on) {
    state.demo = on;
    setSpin(false);
    cancelStep();
    document.getElementById('btn-drag').setAttribute('aria-pressed', String(on));
    document.getElementById('panel').classList.toggle('demo', on);
    detail.setAttribute('aria-live', on ? 'off' : 'polite');
    marine.setVisible(on);
    syncDockVisibility();
    if (on) {
      if (state.strip >= 0) setStrip(-1);
      stopCast();
      setBail(false);
      DRAG.entryFill = LINE.m;
      DRAG.fillChoice = 'current';
      resetDragRun();
      explodeInput.value = 0;
      state.explode = 0;
      applyExplode();
      marine.setSpecies(DRAG.fish);
      state.selected = null;
      paint();
      DRAG.view = 'fight';
      DRAG.look = false;
      setCutAmount(0);
      applyMarineFraming('fight');
      setDockActive('fight');
    } else {
      cancelDragRun();
      if (DRAG.look) {
        DRAG.look = false;
        setCutAmount(0);
      }
      setDockActive('hero');
    }
    syncStudioFloor();
    renderDetail();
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

  function restoreDragFill() {
    resetDragRun();
    DRAG.spool = 0;
    turnSpool();
    resetLine(DRAG.fillChoice === 'current' ? DRAG.entryFill : Number(DRAG.fillChoice));
  }

  function startRun() {
    if (!isAssembled()) return;
    stopCast();
    setBail(false);
    soundCtx();
    restoreDragFill();
    marine.setSpecies(DRAG.fish);
    DRAG.run = true;
    DRAG.status = state.bailCaptured ? 'Holding' : 'Closing bail';
    updateDragReadouts();
    drawDragChart();
  }

  detail.addEventListener('click', (e) => {
    const f = e.target.closest('[data-fish]');
    if (f) {
      if (f.dataset.fish === DRAG.fish) return;
      DRAG.fish = f.dataset.fish;
      marine.setSpecies(DRAG.fish);
      resetDragRun();
      detail.querySelectorAll('[data-fish]').forEach((b) => b.setAttribute('aria-pressed', String(b === f)));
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
    else if (v === 'wind') { setSpin(!state.spin); b.setAttribute('aria-pressed', String(state.spin)); }
    else if (v === 'look') setLook(!DRAG.look);
    else if (v === 'sound') setSound(!SND.on);
    else if (v === 'reset') { setSpin(false); restoreDragFill(); updateDragReadouts(); drawDragChart(); }
    else if (v === 'exit') { setDemo(false); goHome(pickables); }
  });

  detail.addEventListener('input', (e) => {
    if (e.target.id !== 'drag-kg') return;
    DRAG.kg = +e.target.value;
    applyDrag();
    applyExplode();
    updateDragReadouts();
    drawDragChart();
  });

  detail.addEventListener('change', (e) => {
    if (e.target.id !== 'dg-fill') return;
    DRAG.fillChoice = e.target.value;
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
    DRAG.pull = DRAG.t < f.end ? fishPull(f, DRAG.t - dt / 2) : 0;
    DRAG.peak = Math.max(DRAG.peak, DRAG.pull);
    const motion = advanceDrag(DRAG.omega, DRAG.pull, DRAG.kg, fullRadius, radius, dt);
    const moved = applyLineMotion(retrieveM || 0, motion.angle * radius, dt);
    const turn = moved.paid / ((radius + packRadius() / 100) / 2);
    const exhausted = LINE.m <= 1e-8 && (moved.gain < 0 || moved.retrieved === 0);
    DRAG.omega = exhausted ? 0 : motion.omega;
    DRAG.v = moved.paid / dt;
    DRAG.out += moved.paid;
    DRAG.retrieved += moved.retrieved;
    DRAG.net -= moved.gain;
    const slipping = moved.paid > 0;
    if (slipping) { DRAG.spool += turn; turnSpool(); }
    const status = exhausted ? 'Line exhausted' : slipping ? 'Slipping' : 'Holding';
    if (status !== DRAG.status) {
      DRAG.status = status;
      say(status === 'Line exhausted' ? status : `Spool ${status.toLowerCase()}`);
    }
    DRAG.hist.push({ t: DRAG.t, pull: DRAG.pull, limit: motion.limit, out: DRAG.out, net: DRAG.net, slipping, status });
    if (exhausted || (DRAG.t >= f.end && DRAG.omega === 0)) {
      DRAG.run = false;
      DRAG.v = 0;
      setSpin(false);
      stopDrag(exhausted);
      DRAG.verdict = evaluateFightVerdict({
        species: DRAG.fish,
        peakPull: DRAG.peak,
        dragSetting: DRAG.kg,
        netOut: DRAG.net,
        grossOut: DRAG.out,
        status: DRAG.status,
      });
      const rec = playground.recordCatch(DRAG.verdict);
      syncPlaygroundUI();
      if (rec.badge) showToast(rec.badge);
      say(`${DRAG.verdict.title} ${dragSummary()}`);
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
    const net = DRAG.net < -0.05 ? 'Net line retrieved was ' : 'Net line out was ';
    return `Peak pull ${DRAG.peak.toFixed(1)} kilogram-force. ${net}${Math.abs(DRAG.net).toFixed(1)} metres.${DRAG.status === 'Line exhausted' ? ' The spool emptied.' : ''}`;
  }

  function updateDragReadouts() {
    const o = document.getElementById('drag-out');
    if (!o) return;
    o.textContent = `${DRAG.kg.toFixed(1)} kgf`;
    document.getElementById('drag-kg').setAttribute('aria-valuetext', `${DRAG.kg.toFixed(1)} kilogram-force at full spool`);
    const done = !DRAG.run && DRAG.hist.length > 0;
    document.getElementById('dg-pull-l').textContent = done ? 'Peak pull' : 'Pull';
    document.getElementById('dg-pull').textContent = DRAG.hist.length ? `${(done ? DRAG.peak : DRAG.pull).toFixed(1)} kgf` : '–';
    const st = document.getElementById('dg-status');
    st.textContent = DRAG.status;
    st.className = 'st' + (DRAG.status === 'Slipping' ? ' slip' : '');
    document.getElementById('dg-net-l').textContent = DRAG.net < -0.05 ? 'Net retrieved' : 'Net line out';
    document.getElementById('dg-out').textContent = `${Math.abs(DRAG.net).toFixed(1)} m`;
    const gross = document.getElementById('dg-gross');
    gross.hidden = DRAG.retrieved < 0.05;
    if (!gross.hidden) gross.textContent = `Spool gave ${DRAG.out.toFixed(1)} m while the rotor took up ${DRAG.retrieved.toFixed(1)} m.`;

    const meter = document.getElementById('dg-meter');
    const meterLabel = document.getElementById('dg-meter-label');
    const meterPct = document.getElementById('dg-meter-pct');
    const meterBar = document.getElementById('dg-meter-bar');
    if (meter && meterBar) {
      const currentLimit = dragLimit(DRAG.kg, LINE.rFull, packRadius(), DRAG.omega > 0);
      const tState = computeTensionState({
        species: DRAG.fish,
        pullKgf: DRAG.run ? DRAG.pull : 0,
        dragLimitKgf: currentLimit,
        slipSpeedMs: DRAG.v,
        lineLeftM: LINE.m,
      });
      meter.dataset.level = tState.level;
      meterBar.dataset.level = tState.level;
      meterBar.style.width = `${tState.pct}%`;
      if (meterLabel) meterLabel.textContent = tState.label;
      if (meterPct) meterPct.textContent = `${tState.pct}%`;
    }

    const verdictEl = document.getElementById('dg-verdict');
    if (verdictEl) {
      if (DRAG.verdict && done) {
        verdictEl.hidden = false;
        verdictEl.dataset.tone = DRAG.verdict.tone;
        verdictEl.className = `dg-verdict is-${DRAG.verdict.tone}`;
        verdictEl.innerHTML =
          `<h3 class="dg-verdict-title">${esc(DRAG.verdict.title)}</h3>` +
          `<p class="dg-verdict-detail">${esc(DRAG.verdict.detail)}</p>`;
      } else {
        verdictEl.hidden = true;
      }
    }

    const wind = detail.querySelector('[data-dg="wind"]');
    if (wind) wind.setAttribute('aria-pressed', String(state.spin));
    const chart = document.getElementById('dg-canvas');
    if (done) chart.setAttribute('aria-label', `Fish pull and drag threshold over the run. ${dragSummary()}`);
    else if (!DRAG.hist.length) chart.setAttribute('aria-label', 'Fish pull and drag threshold. Press Fish pulls to start.');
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
    const input = document.getElementById('speed');
    const out = document.getElementById('speed-out');
    function sync() {
      state.speed = input.value / 100;
      out.textContent = `${state.speed.toFixed(2)} handle turns/s`;
    }
    input.addEventListener('input', sync);
    sync();
  })();

  function updateKinematicsReadout(rp, assembled) {
    const pickup = pickupPerTurnCm(GEAR_RATIO, rp);
    const velocity = Math.round((LINE.velocity || 0) * 100);
    const movement = `${Math.abs(velocity)} cm/s${velocity > 0 ? ' in' : velocity < 0 ? ' out' : ''}`;
    const lineStr = `${pickup.toFixed(1)} cm/turn at this fill · ${movement}`;
    const handleTurns = state.angle / (Math.PI * 2);
    const gearStr = `Handle ${handleTurns.toFixed(1)} rev · Rotor ${(handleTurns * GEAR_RATIO).toFixed(1)} rev · Spool ${Math.abs(osc.position.x * 10).toFixed(1)} mm back`;
    if (pickupReadout.textContent !== lineStr) pickupReadout.textContent = lineStr;
    if (drivetrainReadout.textContent !== gearStr) drivetrainReadout.textContent = gearStr;
    const stepUnavailable = String(!assembled || state.strip >= 0 || state.castRun || stepRemaining > 0);
    if (stepButton.getAttribute('aria-disabled') !== stepUnavailable) stepButton.setAttribute('aria-disabled', stepUnavailable);
    const label = stepRemaining > 0 ? 'Turning…' : 'One turn';
    if (stepButton.textContent !== label) stepButton.textContent = label;
  }

  document.getElementById('btn-pins').addEventListener('click', (e) => {
    state.pins = !state.pins;
    e.currentTarget.setAttribute('aria-pressed', String(state.pins));
    syncPins();
  });

  explodeInput.addEventListener('input', (e) => {
    if (state.strip >= 0) return;
    if (+e.target.value > 0) {
      setSpin(false);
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
    else if (key === '6' && state.demo) setCamPreset('fish');
    else if (key === ' ') { e.preventDefault(); setSpin(!state.spin); }
    else if (key === 'x') setXray(!state.xray);
    else if (key === 'd') { const on = !state.demo; setDemo(on); if (!on) goHome(pickables); }
    else if (key === 'b' && isAssembled()) { setBail(!state.bailTarget); if (state.bailTarget) setSpin(false); }
    else if (key === 't') applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
    else if (key === 'r' || key === 'escape') {
      if (badgesPop && !badgesPop.hidden) {
        badgesPop.hidden = true;
        if (badgesBtn) badgesBtn.setAttribute('aria-expanded', 'false');
      } else {
        setCamPreset('hero');
      }
    }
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
      lineSw.title = BRAID_NAMES[sec];
    }
    lineSw.hidden = !hasLine;
    const nextColour = (Math.floor(LINE.m / SECTION) + 1) * SECTION - LINE.m;
    const txt = !hasLine
      ? 'Spool empty'
      : LINE.m >= LINE.cap
        ? `Spool full · ${LINE.cap} m`
        : `Line on spool ${LINE.m.toFixed(1)} m · next colour in ${nextColour.toFixed(1)} m`;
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
    const open = !state.bailCaptured;
    const tangentOffset = Math.acos(Math.min(1, rp / RY));
    const pt = (x, y, z) => LP[n++].set(x, y, z);

    // In Drag Demo, route the taut braid straight to the hooked squid/fish lure!
    const targetEnd = state.demo ? marine.getAttachPoint(fishAttach) : GUIDE;

    if (!open) {
      const a = r - tangentOffset;
      const touchX = LINE.velocity < 0 && wrapState.wrapTip ? wrapState.wrapTip.x + ox : RX;
      pt(touchX, rp * Math.cos(a), rp * Math.sin(a));
      const c = r + ROLLER_TILT;
      const cy = RY * Math.cos(r);
      const cz = RY * Math.sin(r);
      const cc = Math.cos(c);
      const sc = Math.sin(c);
      const gx = targetEnd.x - RX;
      const gy = (targetEnd.y - cy) * cc + (targetEnd.z - cz) * sc;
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
      tagStart = n - 1;
      if (state.demo) {
        // Gentle tensioned catenary from the line roller down into the water to the creature's lure.
        const startX = LP[tagStart].x;
        const startY = LP[tagStart].y;
        const startZ = LP[tagStart].z;
        const slackDip = Math.max(0.05, 0.75 / (1 + DRAG.pull * 1.8));
        const segs = 16;
        for (let k = 1; k <= segs; k++) {
          const f = k / segs;
          pt(
            startX + (targetEnd.x - startX) * f,
            startY + (targetEnd.y - startY) * f - slackDip * 4 * f * (1 - f),
            startZ + (targetEnd.z - startZ) * f
          );
        }
      } else {
        pt(GUIDE.x, GUIDE.y, GUIDE.z);
      }
    } else {
      const lipX = 5.49 + ox;
      const lipRadius = 2.36;
      const phi = wrapState.wrapTip
        ? wrapState.wrapTip.angle - tangentOffset + P.spool.g.rotation.x
        : Math.atan2(GUIDE.z, GUIDE.y) - (state.castPhase || 0);
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      pt((wrapState.wrapTip ? wrapState.wrapTip.x : 5.05) + ox, rp * cp, rp * sp);
      pt(lipX - 0.23, lipRadius * cp, lipRadius * sp);
      pt(lipX, lipRadius * cp, lipRadius * sp);
      tagStart = n - 1;
      const sag = state.castRun ? 0 : 3.2 * state.slack;
      for (let k = 1; k <= 48; k++) {
        const f = Math.pow(k / 48, 1.6);
        const dx = (GUIDE.x - lipX) * f;
        const angle = phi + (state.castRun ? 0.48 * dx : 0);
        const radius = lipRadius * (1 - f) * Math.exp(-dx / (state.castRun ? 9 : 5));
        pt(lipX + dx, GUIDE.y * f + radius * Math.cos(angle) - sag * 4 * f * (1 - f), GUIDE.z * f + radius * Math.sin(angle));
      }
    }

    drawLine(LP.slice(0, n));
    let len = 0;
    for (let k = tagStart; k + 1 < n && len < TAG_SPAN; k++) len += LP[k].distanceTo(LP[k + 1]);
    len = Math.min(TAG_SPAN, len);
    for (let k = 0; k < TAGS; k++) {
      const tg = tags[k];
      const f = (((k + LINE.phase) % TAGS) + TAGS) % TAGS / TAGS;
      tg.visible = !open || state.castRun;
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
      const sc = Math.max(0.001, Math.min(1, f * TAGS * 0.8, (1 - f) * TAGS * 0.8));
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
    if (state.spin && !crank) da += dt * Math.PI * 2 * state.speed;
    advance(da, dt);
  }

  let last = performance.now();
  document.addEventListener('visibilitychange', () => { last = performance.now(); });

  function frame(now) {
    const dt = Math.max(0, Math.min(0.25, (now - last) / 1000));
    last = now;
    const count = Math.max(1, Math.ceil(dt * 120));
    if (dt > 0) {
      for (let s = 0; s < count; s++) simulateStep(dt / count, state.manualAngle / count);
      state.manualAngle = 0;
    }
    if (!DRAG.run && SND.drag) stopDrag();
    if (state.demo) {
      const currentLimit = dragLimit(DRAG.kg, LINE.rFull, packRadius(), DRAG.omega > 0);
      marine.update({
        dt,
        elapsed: now / 1000,
        pullKgf: DRAG.run ? DRAG.pull : 0,
        dragLimitKgf: currentLimit,
        slipSpeedMs: DRAG.v,
        netOutM: DRAG.net,
        running: DRAG.run,
      });
      if ((DRAG.view === 'fight' || DRAG.view === 'fish') && !drag && pointers.size === 0) {
        applyMarineFraming(DRAG.view, true);
      }
      if ((DRAG.run || DRAG.v) && now - DRAG.lastDraw > 33) {
        DRAG.lastDraw = now;
        updateDragReadouts();
        drawDragChart();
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
    applyCamera();
    renderer.render(scene, camera);
    updatePins(moving);
    updateScale();
    soundIdle(now);
    requestAnimationFrame(frame);
  }

  applyTheme(currentTheme, false);
  pose();
  applyDrag();
  applyExplode();
  syncStudioFloor();
  syncDockVisibility();
  syncPlaygroundUI();
  renderDetail();
  syncPins();
  paint();
  resize();
  goHome(pickables, true);
  applyCamera();
  requestAnimationFrame(frame);

  window.__reel = {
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
    dragStep,
    setDemo,
    setDragView,
    setCamPreset,
    applyTheme,
    applyDrag,
    startRun,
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
