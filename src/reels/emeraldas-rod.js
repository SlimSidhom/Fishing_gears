import * as T from '../../vendor/three.module.min.js';
import {
  GUIDE_U,
  ROD_LENGTH_CM,
  ROD_ORIGIN_X,
  ROD_ORIGIN_Y,
  computeRodCurve,
  effectiveRodLoadKgf,
  sampleRodCurve,
  stepRodDynamics,
} from '../physics/rod-bend.js';

// Authentic 3D Daiwa 24 Emeraldas AIR 83ML Eging Rod.
// Units: centimetres (cm), mounted in reel `root` space (where `root.scale.z = -1`).
// - Reel foot sits at x in [-2.2, 4.2], y = 8.26, z = 0.
// - Rod blank centerline at the reel seat is y = 8.95, z = 0, running horizontally along +X.
// - Rigid handle & AIR SENSOR SEAT span x in [-24, 8.0].
// - Flexible bending blank starts at (8.0, 8.95, 0) with arc length 74 cm (straight tip at x = 82).

const BLANK_SEGMENTS = 40;
const BLANK_RADIAL = 16;
const CARTOUCHE_U0 = 0.002;
const CARTOUCHE_U1 = 0.118;
const CARTOUCHE_SEGMENTS = 6;
const FERRULE_U = 0.48;

// 9 authentic guides matching GUIDE_U = [0.22, 0.35, 0.47, 0.58, 0.68, 0.77, 0.85, 0.93, 1.00]
const GUIDE_SPECS = [
  { u: GUIDE_U[0], type: 'strip', ringR: 0.78, standoff: 1.65, tubeR: 0.095, linerR: 0.052, wrapLen: 0.86, ringForward: 0 },
  { u: GUIDE_U[1], type: 'ags',   ringR: 0.56, standoff: 1.15, tubeR: 0.072, linerR: 0.042, wrapLen: 1.12, ringForward: 0 },
  { u: GUIDE_U[2], type: 'ags',   ringR: 0.48, standoff: 0.96, tubeR: 0.064, linerR: 0.038, wrapLen: 0.82, ringForward: 0 },
  { u: GUIDE_U[3], type: 'ags',   ringR: 0.41, standoff: 0.80, tubeR: 0.056, linerR: 0.034, wrapLen: 0.84, ringForward: 0 },
  { u: GUIDE_U[4], type: 'ags',   ringR: 0.35, standoff: 0.66, tubeR: 0.050, linerR: 0.030, wrapLen: 0.74, ringForward: 0 },
  { u: GUIDE_U[5], type: 'ags',   ringR: 0.30, standoff: 0.54, tubeR: 0.045, linerR: 0.028, wrapLen: 0.66, ringForward: 0 },
  { u: GUIDE_U[6], type: 'ags',   ringR: 0.26, standoff: 0.45, tubeR: 0.040, linerR: 0.025, wrapLen: 0.58, ringForward: 0 },
  { u: GUIDE_U[7], type: 'ags',   ringR: 0.22, standoff: 0.38, tubeR: 0.036, linerR: 0.023, wrapLen: 0.50, ringForward: 0 },
  { u: GUIDE_U[8], type: 'tip',   ringR: 0.20, standoff: 0.30, tubeR: 0.040, linerR: 0.024, wrapLen: 0.30, ringForward: 0.14 },
];

const texCache = {};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth blank taper from r = 0.50 cm at u = 0 (x = 8.0) down to r = 0.13 cm at u = 1 (tip).
function blankRadiusAt(u) {
  const uc = clamp(u, 0, 1);
  return 0.50 - 0.37 * Math.pow(uc, 0.88);
}

/* ----------------------------------------------------- procedural textures */

function getEvaBumpTex() {
  if (texCache.eva) return texCache.eva;
  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const rng = mulberry32(8301);

  const img = g.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const v = Math.round(126 + (rng() - 0.5) * 44);
    const p = i * 4;
    d[p] = v;
    d[p + 1] = v;
    d[p + 2] = v;
    d[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  for (let i = 0; i < 1600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.6 + rng() * 1.4;
    g.fillStyle = rng() < 0.65
      ? `rgba(38,38,38,${0.30 + rng() * 0.34})`
      : `rgba(198,198,198,${0.20 + rng() * 0.24})`;
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        const px = x + ox;
        const py = y + oy;
        if (px < -r || px > size + r || py < -r || py > size + r) continue;
        g.beginPath();
        g.arc(px, py, r, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(6, 5);
  tex.anisotropy = 4;
  texCache.eva = tex;
  return tex;
}

// Seamless diagonal +/-45 deg X45 carbon bias-weave charcoal albedo + bump textures
function getX45CarbonTextures() {
  if (texCache.x45) return texCache.x45;
  const size = 256;

  // Color map
  const cc = makeCanvas(size, size);
  const cg = cc.getContext('2d');
  cg.fillStyle = '#1b1f24';
  cg.fillRect(0, 0, size, size);

  const step = 16;
  // +45 deg carbon bias strips
  for (let k = -size; k < size * 2; k += step) {
    const grad = cg.createLinearGradient(k, 0, k + step * 0.6, step * 0.6);
    grad.addColorStop(0.0, 'rgba(18, 21, 25, 0.55)');
    grad.addColorStop(0.5, 'rgba(54, 61, 70, 0.42)');
    grad.addColorStop(1.0, 'rgba(16, 19, 23, 0.55)');
    cg.strokeStyle = grad;
    cg.lineWidth = step * 0.48;
    cg.beginPath();
    cg.moveTo(k, 0);
    cg.lineTo(k + size, size);
    cg.stroke();
  }
  // -45 deg cross-woven carbon bias strips
  for (let k = -size; k < size * 2; k += step) {
    cg.strokeStyle = 'rgba(42, 48, 56, 0.36)';
    cg.lineWidth = step * 0.42;
    cg.beginPath();
    cg.moveTo(k, size);
    cg.lineTo(k + size, 0);
    cg.stroke();
  }
  // Subtle micro-filament diagonal sheen
  cg.strokeStyle = 'rgba(92, 102, 114, 0.14)';
  cg.lineWidth = 1.2;
  for (let k = -size; k < size * 2; k += 8) {
    cg.beginPath();
    cg.moveTo(k, 0);
    cg.lineTo(k + size, size);
    cg.stroke();
  }

  const map = new T.CanvasTexture(cc);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(22, 2);
  map.anisotropy = 8;

  // Matching bump map for tactile X45 weave catchlights
  const bc = makeCanvas(size, size);
  const bg = bc.getContext('2d');
  bg.fillStyle = '#7c7c7c';
  bg.fillRect(0, 0, size, size);
  for (let k = -size; k < size * 2; k += step) {
    bg.strokeStyle = 'rgba(176, 176, 176, 0.45)';
    bg.lineWidth = step * 0.44;
    bg.beginPath();
    bg.moveTo(k, 0);
    bg.lineTo(k + size, size);
    bg.stroke();

    bg.strokeStyle = 'rgba(84, 84, 84, 0.38)';
    bg.lineWidth = step * 0.40;
    bg.beginPath();
    bg.moveTo(k, size);
    bg.lineTo(k + size, 0);
    bg.stroke();
  }

  const bumpMap = new T.CanvasTexture(bc);
  bumpMap.colorSpace = T.NoColorSpace;
  bumpMap.wrapS = bumpMap.wrapT = T.RepeatWrapping;
  bumpMap.repeat.set(22, 2);
  bumpMap.anisotropy = 4;

  texCache.x45 = { map, bumpMap };
  return texCache.x45;
}

// Marbled forged-carbon texture for Daiwa AGS carbon guide frames
function getAgsCarbonTex() {
  if (texCache.ags) return texCache.ags;
  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const rng = mulberry32(8302);

  g.fillStyle = '#181b20';
  g.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 14 + rng() * 34;
    const w = 4 + rng() * 10;
    const ang = rng() * Math.PI;
    const lum = Math.round(28 + rng() * 54);
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.fillStyle = `rgba(${lum}, ${lum + 4}, ${lum + 8}, ${0.26 + rng() * 0.35})`;
    g.beginPath();
    g.ellipse(0, 0, len * 0.5, w * 0.5, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  texCache.ags = tex;
  return tex;
}

// Crisp silver-framed "AIR SENSOR" seat inlay emblem (matches official Daiwa 24 Emeraldas AIR seat)
function getAirSensorBadgeTex() {
  if (texCache.airSensor) return texCache.airSensor;
  const w = 512;
  const h = 160;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');

  g.fillStyle = '#14171c';
  g.fillRect(0, 0, w, h);

  // Subtle brushed dark titanium gradient inside badge
  const bg = g.createLinearGradient(0, 12, 0, h - 12);
  bg.addColorStop(0.0, '#2a3038');
  bg.addColorStop(0.45, '#171b20');
  bg.addColorStop(1.0, '#232830');
  g.fillStyle = bg;
  g.fillRect(14, 18, w - 28, h - 36);

  // Crisp outer metallic silver chamfer bezel
  g.strokeStyle = '#dbe2e8';
  g.lineWidth = 6;
  g.strokeRect(16, 20, w - 32, h - 40);

  // Subtle emerald-teal inner micro-accent line
  g.strokeStyle = 'rgba(0, 184, 166, 0.72)';
  g.lineWidth = 2.5;
  g.strokeRect(24, 28, w - 48, h - 56);

  // Crisp wide-tracked "AIR SENSOR" typography
  g.fillStyle = '#f2f6fa';
  g.font = '700 44px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('AIR SENSOR', w * 0.5, h * 0.52);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  texCache.airSensor = tex;
  return tex;
}

// High-res matte charcoal cartouche decal ("Emeraldas AIR 83ML") with subtle X45 carbon weave.
// Drawn upright on BOTH flanks so it reads cleanly left-to-right from world +Z and world -Z under root.scale.z = -1.
function getCartoucheDecalTex() {
  if (texCache.cartouche) return texCache.cartouche;
  const W = 1024;
  const H = 512;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');

  // Deep matte charcoal carbon base
  g.fillStyle = '#1a1e23';
  g.fillRect(0, 0, W, H);

  // Subtle diagonal X45 carbon bias weave across the cartouche background
  const step = 20;
  for (let k = -H; k < W + H; k += step) {
    g.strokeStyle = 'rgba(54, 62, 72, 0.28)';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + H, H);
    g.stroke();

    g.strokeStyle = 'rgba(38, 44, 52, 0.24)';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(k, H);
    g.lineTo(k + H, 0);
    g.stroke();
  }

  // Glossy dark trim bands + crisp metallic emerald-teal double pinstripes at rear and front borders
  g.fillStyle = '#0d1014';
  g.fillRect(0, 0, 56, H);
  g.fillRect(W - 56, 0, 56, H);

  [18, 34, W - 38, W - 22].forEach((xPos) => {
    const tg = g.createLinearGradient(xPos, 0, xPos + 8, 0);
    tg.addColorStop(0, '#007a6e');
    tg.addColorStop(0.5, '#00d9c2');
    tg.addColorStop(1, '#007a6e');
    g.fillStyle = tg;
    g.fillRect(xPos, 0, 8, H);
  });

  function drawCartoucheBand(centerY, flip180) {
    g.save();
    g.translate(W * 0.5, centerY);
    if (flip180) g.rotate(Math.PI);

    // Subtle dark satin panel behind logo
    const panelGrad = g.createLinearGradient(-420, -68, 420, 68);
    panelGrad.addColorStop(0.0, 'rgba(10, 14, 18, 0.0)');
    panelGrad.addColorStop(0.12, 'rgba(10, 14, 18, 0.52)');
    panelGrad.addColorStop(0.88, 'rgba(10, 14, 18, 0.52)');
    panelGrad.addColorStop(1.0, 'rgba(10, 14, 18, 0.0)');
    g.fillStyle = panelGrad;
    g.fillRect(-430, -66, 860, 132);

    // Stylized Emeraldas squid-crest icon on the left
    g.save();
    g.translate(-342, -6);
    g.strokeStyle = '#d8e3ec';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-36, 0);
    g.quadraticCurveTo(-8, -24, 24, -10);
    g.quadraticCurveTo(-2, 0, 24, 10);
    g.quadraticCurveTo(-8, 24, -36, 0);
    g.stroke();
    g.fillStyle = '#00cbb6';
    g.beginPath();
    g.arc(-12, 0, 5.5, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Signature cursive-italic "Emeraldas" wordmark
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = 'italic 700 66px Georgia, "Times New Roman", serif';
    g.fillStyle = 'rgba(0, 0, 0, 0.55)';
    g.fillText('Emeraldas', -296, -10);

    const logoGrad = g.createLinearGradient(0, -44, 0, 20);
    logoGrad.addColorStop(0.0, '#f5fafc');
    logoGrad.addColorStop(0.55, '#c8d6de');
    logoGrad.addColorStop(1.0, '#72d8ce');
    g.fillStyle = logoGrad;
    g.fillText('Emeraldas', -298, -12);

    // Bold "AIR 83ML" designation in luminous silver & emerald accent
    g.font = '800 54px "Segoe UI", Arial, sans-serif';
    g.fillStyle = '#00d6c0';
    g.fillText('AIR', 38, -10);
    g.fillStyle = '#edf3f8';
    g.fillText('83ML', 142, -10);

    // Thin luminous emerald underline rule
    const lineGrad = g.createLinearGradient(-300, 0, 340, 0);
    lineGrad.addColorStop(0.0, 'rgba(0, 198, 178, 0.0)');
    lineGrad.addColorStop(0.15, 'rgba(0, 212, 190, 0.92)');
    lineGrad.addColorStop(0.85, 'rgba(0, 212, 190, 0.82)');
    lineGrad.addColorStop(1.0, 'rgba(0, 198, 178, 0.0)');
    g.fillStyle = lineGrad;
    g.fillRect(-300, 22, 650, 3);

    // Crisp micro-technical spec line underneath
    g.font = '600 18px "Segoe UI", Arial, sans-serif';
    g.fillStyle = '#9aa8b4';
    g.fillText('SVF NANOPLUS   ·   X45   ·   AGS   ·   V-JOINT α   ·   EGI 1.8-3.5   PE 0.4-1.0', -296, 44);

    g.restore();
  }

  // Fight-camera flank (world +Z / local -Z, phi = PI/2 -> uv.y = 0.75 -> canvas y = 0.25 * H)
  drawCartoucheBand(H * 0.25, false);
  // Opposite flank (world -Z / local +Z, phi = 3*PI/2 -> uv.y = 0.25 -> canvas y = 0.75 * H)
  drawCartoucheBand(H * 0.75, true);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.ClampToEdgeWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 8;
  texCache.cartouche = tex;
  return tex;
}

/* ------------------------------------------------------- geometry helpers */

function addShadowMesh(parent, geo, mat, pos, rot) {
  const m = new T.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function latheAlongX(pts, seg = 64) {
  const v2 = pts.map((p) => new T.Vector2(Math.max(0.001, p[1]), p[0]));
  const geo = new T.LatheGeometry(v2, seg);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function splineLatheX(ctrlPts, samples = 48, seg = 64) {
  const sp = new T.SplineCurve(ctrlPts.map((p) => new T.Vector2(p[0], p[1])));
  const sampled = sp.getPoints(samples).map((v) => [v.x, v.y]);
  return latheAlongX(sampled, seg);
}

function cylAlongX(rRear, rFront, x0, x1, seg = 48, openEnded = false) {
  const g = new T.CylinderGeometry(rFront, rRear, x1 - x0, seg, 1, openEnded);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) * 0.5, 0, 0);
  return g;
}

function torusAlongX(r, tube, x, radialSeg = 14, tubularSeg = 64) {
  const g = new T.TorusGeometry(r, tube, radialSeg, tubularSeg);
  g.rotateY(Math.PI / 2);
  g.translate(x, 0, 0);
  return g;
}

function ringCollarX(x0, x1, rIn, rOut, seg = 64) {
  const e = Math.min(0.018, (x1 - x0) * 0.25, (rOut - rIn) * 0.35);
  return latheAlongX([
    [x0, rIn],
    [x0, rOut - e],
    [x0 + e, rOut],
    [x1 - e, rOut],
    [x1, rOut - e],
    [x1, rIn],
    [x0, rIn],
  ], seg);
}

function tubeAlongPoints(pts, radius, tubularSeg = 14, radialSeg = 10) {
  const crv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])));
  return new T.TubeGeometry(crv, tubularSeg, radius, radialSeg, false);
}

// Builds a reusable dynamic tubular mesh (positions + analytical normals updated in-place).
function createDynamicTubeGeo(segCount, radialCount, uRepeat = 1) {
  const ringVerts = radialCount + 1;
  const vertCount = (segCount + 1) * ringVerts;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let i = 0; i <= segCount; i++) {
    const uFrac = i / segCount;
    for (let j = 0; j <= radialCount; j++) {
      const vFrac = j / radialCount;
      const vi = (i * ringVerts + j) * 2;
      uvs[vi] = uFrac * uRepeat;
      uvs[vi + 1] = 1 - vFrac;
    }
  }

  for (let i = 0; i < segCount; i++) {
    for (let j = 0; j < radialCount; j++) {
      const p00 = i * ringVerts + j;
      const p10 = (i + 1) * ringVerts + j;
      const p11 = p10 + 1;
      const p01 = p00 + 1;
      // Outward winding for frame P(u, phi) = C + r * (-N*cos(phi) + B*sin(phi))
      indices.push(p00, p10, p11, p00, p11, p01);
    }
  }

  const geo = new T.BufferGeometry();
  const posAttr = new T.BufferAttribute(positions, 3);
  const nrmAttr = new T.BufferAttribute(normals, 3);
  posAttr.setUsage(T.DynamicDrawUsage);
  nrmAttr.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('normal', nrmAttr);
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return { geo, posAttr, nrmAttr, positions, normals };
}

/* ----------------------------------------------------- rigid handle & seat */

function buildHandleAndSeat(materials) {
  const grp = new T.Group();
  grp.name = 'emeraldasHandleSeat';
  grp.position.set(0, ROD_ORIGIN_Y, 0);

  const {
    evaMat,
    splitCarbonMat,
    pianoBlackMat,
    epoxyBlackMat,
    emeraldMetalMat,
    emeraldGlowMat,
    darkThreadMat,
    airSensorMat,
  } = materials;

  // 1. Flared matte-black EVA butt grip (x = -24.0 .. -17.5) with chamfered butt cap
  addShadowMesh(
    grp,
    latheAlongX([
      [-24.02, 0.001],
      [-24.02, 0.86],
      [-23.92, 1.00],
      [-23.72, 1.08],
      [-23.56, 1.12],
      [-23.56, 0.56],
    ], 56),
    pianoBlackMat
  );
  // Subtle recessed emerald-teal accent ring at butt cap transition
  addShadowMesh(grp, torusAlongX(1.09, 0.032, -23.62, 12, 56), emeraldMetalMat);

  // Flared ergonomic EVA foam rear butt grip
  addShadowMesh(
    grp,
    splineLatheX([
      [-23.58, 1.12],
      [-23.15, 1.21],
      [-22.40, 1.24],
      [-21.35, 1.14],
      [-20.15, 0.99],
      [-19.10, 0.95],
      [-18.25, 0.98],
      [-17.70, 0.90],
      [-17.62, 0.82],
    ], 44, 56),
    evaMat
  );

  // Bright metallic emerald-teal winding check (#00a896) at x = -17.5
  addShadowMesh(
    grp,
    latheAlongX([
      [-17.64, 0.55],
      [-17.64, 0.88],
      [-17.54, 0.91],
      [-17.40, 0.84],
      [-17.26, 0.65],
      [-17.22, 0.565],
    ], 56),
    emeraldMetalMat
  );
  // Glossy epoxy wrap + double emerald-teal pinstripes at x = -17.5 rear blank exit
  addShadowMesh(grp, cylAlongX(0.565, 0.555, -17.24, -16.80, 48), epoxyBlackMat);
  addShadowMesh(grp, torusAlongX(0.568, 0.022, -17.12, 12, 48), emeraldMetalMat);
  addShadowMesh(grp, torusAlongX(0.564, 0.022, -16.95, 12, 48), emeraldMetalMat);

  // 2. Exposed matte charcoal X45 carbon split-grip blank (x = -17.5 .. -7.5)
  addShadowMesh(grp, cylAlongX(0.545, 0.525, -17.50, -7.45, 48), splitCarbonMat);
  // Subtle machined decorative trim ring along split-grip rear section
  addShadowMesh(grp, ringCollarX(-15.55, -15.42, 0.52, 0.556, 48), darkThreadMat);

  // 3. Contoured matte-black EVA palm grip (x = -7.5 .. -2.2) with double emerald pinstripes at rear
  addShadowMesh(grp, cylAlongX(0.552, 0.565, -7.88, -7.44, 48), epoxyBlackMat);
  addShadowMesh(grp, torusAlongX(0.562, 0.022, -7.76, 12, 48), emeraldMetalMat);
  addShadowMesh(grp, torusAlongX(0.566, 0.022, -7.59, 12, 48), emeraldMetalMat);
  addShadowMesh(grp, ringCollarX(-7.48, -7.36, 0.53, 0.68, 48), emeraldMetalMat);

  // Sculpted matte-black EVA palm grip matching reference profile
  addShadowMesh(
    grp,
    splineLatheX([
      [-7.40, 0.68],
      [-7.18, 0.90],
      [-6.78, 0.94],
      [-6.25, 0.89],
      [-5.55, 1.02],
      [-4.65, 1.09],
      [-3.65, 1.06],
      [-2.85, 0.98],
      [-2.20, 0.88],
    ], 48, 56),
    evaMat
  );

  // 4. Glossy piano-black AIR SENSOR SEAT (Slim Fit) (x = -2.2 .. 4.4)
  // Sculpted carbon-resin barrel contoured with a precision flattened underside reel-foot cradle
  // right above y = 8.26 (local y = -0.69), leaving clean clamping geometry around the reel foot.
  (function buildAirSensorSeat() {
    const seatGeo = splineLatheX([
      [-2.30, 0.88],
      [-1.70, 0.92],
      [-0.80, 0.87],
      [0.35, 0.80],
      [1.55, 0.78],
      [2.65, 0.82],
      [3.55, 0.86],
      [4.35, 0.90],
      [4.46, 0.88],
    ], 44, 64);

    const pos = seatGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);

      // Slim Fit ergonomic waist sculpting (slightly taller arched palm crest, slender flanks)
      const u = clamp((vx + 2.3) / 6.76, 0, 1);
      const waist = Math.sin(u * Math.PI);
      vz *= 1.0 - 0.14 * waist;

      // Upper ergonomic thumb/palm ridge
      if (vy > 0) {
        vy += 0.10 * Math.sin(u * Math.PI * 0.92);
      }
      // Precision reel-foot seating channel along the -Y underside (reel foot top sits at local y = -0.69)
      if (vy < -0.58 && vx > -2.15 && vx < 4.25) {
        const edgeBlend = clamp(Math.min((vx + 2.15) / 0.35, (4.25 - vx) / 0.35), 0, 1);
        const flatY = -0.65 - 0.10 * vz * vz;
        vy = vy + (Math.max(vy, flatY) - vy) * edgeBlend;
      }

      pos.setXYZ(i, vx, vy, vz);
    }
    pos.needsUpdate = true;
    seatGeo.computeVertexNormals();
    addShadowMesh(grp, seatGeo, pianoBlackMat);

    // Contoured rear fixed hood & front sliding hood clamping smoothly around the reel foot tips
    function buildFootHood(xRear, xFront, openTowardPosX) {
      const len = xFront - xRear;
      const segX = 14;
      const segA = 24;
      const pArr = [];
      const idx = [];
      const row = segA + 1;

      for (let ix = 0; ix <= segX; ix++) {
        const t = ix / segX;
        const x = xRear + t * len;
        // Closed rounded throat on outer end, contoured ergonomic lip at open foot-entry mouth
        const openT = openTowardPosX ? t : 1 - t;
        const archDrop = 0.42 - 0.07 * openT * openT;
        const halfW = 0.72 - 0.07 * openT;

        for (let ia = 0; ia <= segA; ia++) {
          const frac = ia / segA;
          // Smooth U-shroud from -Z seat flank (angle 0) down under foot bottom (PI/2) to +Z flank (PI)
          const ang = frac * Math.PI;
          const cz = Math.cos(ang);
          const sn = Math.sin(ang);
          const z = cz * halfW;
          const y = -0.44 - Math.pow(sn, 0.82) * archDrop - (1 - Math.abs(cz)) * 0.16;
          pArr.push(x, y, z);
        }
      }

      for (let ix = 0; ix < segX; ix++) {
        for (let ia = 0; ia < segA; ia++) {
          const a = ix * row + ia;
          const b = (ix + 1) * row + ia;
          const c = (ix + 1) * row + (ia + 1);
          const d = ix * row + (ia + 1);
          idx.push(a, b, c, a, c, d);
        }
      }

      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pArr, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      addShadowMesh(grp, geo, pianoBlackMat);
    }

    buildFootHood(-2.48, -1.12, true);
    buildFootHood(3.08, 4.46, false);

    // Inset metallic silver-framed "AIR SENSOR" emblem hugging the upper contoured seat spine
    (function buildAirSensorBadge() {
      const x0 = -0.15;
      const x1 = 2.15;
      const halfW = 0.24;
      const segX = 12;
      const segZ = 8;
      const pArr = [];
      const uvArr = [];
      const idx = [];
      const row = segZ + 1;

      for (let ix = 0; ix <= segX; ix++) {
        const tx = ix / segX;
        const vx = x0 + tx * (x1 - x0);
        const uSeat = clamp((vx + 2.3) / 6.76, 0, 1);
        // Matches sculpted seat top spine height along x in [-0.15, 2.15]
        const baseTopY = 0.81 - 0.03 * Math.sin(tx * Math.PI) + 0.10 * Math.sin(uSeat * Math.PI * 0.92);
        for (let iz = 0; iz <= segZ; iz++) {
          const tz = iz / segZ;
          const vz = (tz * 2 - 1) * halfW;
          const vy = baseTopY + 0.016 - 0.42 * vz * vz;
          pArr.push(vx, vy, vz);
          // Under root.scale.z = -1, +Z is world -Z (top when viewed from +Z), +X is right
          uvArr.push(tx, tz);
        }
      }

      for (let ix = 0; ix < segX; ix++) {
        for (let iz = 0; iz < segZ; iz++) {
          const a = ix * row + iz;
          const b = (ix + 1) * row + iz;
          const c = (ix + 1) * row + (iz + 1);
          const d = ix * row + (iz + 1);
          idx.push(a, d, c, a, c, b);
        }
      }

      const bGeo = new T.BufferGeometry();
      bGeo.setAttribute('position', new T.Float32BufferAttribute(pArr, 3));
      bGeo.setAttribute('uv', new T.Float32BufferAttribute(uvArr, 2));
      bGeo.setIndex(idx);
      bGeo.computeVertexNormals();
      addShadowMesh(grp, bGeo, airSensorMat);
    })();
  })();

  // Dark machined locking screw threads under the front-locking nut collar
  addShadowMesh(grp, cylAlongX(0.71, 0.71, 3.85, 5.25, 48), darkThreadMat);
  for (let tx = 4.05; tx <= 4.85; tx += 0.16) {
    addShadowMesh(grp, torusAlongX(0.725, 0.018, tx, 8, 40), darkThreadMat);
  }

  // 5. Glossy black skeletonized/slotted front-locking screw nut (x = 4.4 .. 7.4)
  // Rear stepped glossy black lock collar + twin luminous metallic emerald-teal trim rings
  addShadowMesh(
    grp,
    latheAlongX([
      [4.38, 0.72],
      [4.38, 0.90],
      [4.50, 0.95],
      [5.18, 0.94],
      [5.28, 0.90],
      [5.28, 0.74],
    ], 64),
    pianoBlackMat
  );
  // Twin emerald-teal anodized trim rings framing the rear collar of the screw nut
  addShadowMesh(grp, torusAlongX(0.945, 0.028, 4.86, 14, 64), emeraldGlowMat);
  addShadowMesh(grp, torusAlongX(0.935, 0.028, 5.10, 14, 64), emeraldGlowMat);

  // Luminous metallic emerald-teal anodized inner sleeve (x = 5.18 .. 7.12) shining through cutout slots!
  addShadowMesh(
    grp,
    latheAlongX([
      [5.18, 0.76],
      [5.48, 0.75],
      [6.15, 0.72],
      [6.82, 0.68],
      [7.14, 0.64],
      [7.14, 0.51],
    ], 64),
    emeraldGlowMat
  );
  // Bright machined circumferential rings on the inner emerald sleeve to catch specular gleams through slots
  [5.62, 5.92, 6.52, 6.80].forEach((gx, idx) => {
    const gr = 0.752 - idx * 0.022;
    addShadowMesh(grp, torusAlongX(gr, 0.016, gx, 10, 48), emeraldGlowMat);
  });

  // Outer glossy black skeletonized cage with 8 radial cutout ribs & open arched windows
  // Rear outer flange ring
  addShadowMesh(grp, ringCollarX(5.24, 5.48, 0.77, 0.93, 64), pianoBlackMat);
  // Mid-cage slim circumferential stabilizer ring (creates iconic dual-window slotted silhouette)
  addShadowMesh(grp, ringCollarX(6.14, 6.32, 0.74, 0.87, 64), pianoBlackMat);
  // Front tapered glossy black nose bezel closing onto the blank
  addShadowMesh(
    grp,
    latheAlongX([
      [6.94, 0.68],
      [6.94, 0.83],
      [7.12, 0.82],
      [7.32, 0.70],
      [7.42, 0.57],
      [7.42, 0.505],
    ], 64),
    pianoBlackMat
  );
  // Bright emerald-teal trim ring at front bezel lip
  addShadowMesh(grp, torusAlongX(0.815, 0.024, 7.04, 12, 64), emeraldGlowMat);

  // 8 sculpted glossy black radial cutout ribs bridging the open emerald-teal windows
  const RIB_COUNT = 8;
  for (let k = 0; k < RIB_COUNT; k++) {
    const a = (k / RIB_COUNT) * Math.PI * 2 + Math.PI / RIB_COUNT;
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    const ribGeo = tubeAlongPoints([
      [5.40, cs * 0.872, sn * 0.872],
      [5.85, cs * 0.852, sn * 0.852],
      [6.30, cs * 0.830, sn * 0.830],
      [6.72, cs * 0.808, sn * 0.808],
      [7.02, cs * 0.786, sn * 0.786],
    ], 0.064, 12, 8);
    addShadowMesh(grp, ribGeo, pianoBlackMat);
  }

  // 6. Front winding check & blank base exit collar (x = 7.38 .. 8.05)
  addShadowMesh(grp, cylAlongX(0.514, 0.502, 7.36, 8.04, 48), splitCarbonMat);
  addShadowMesh(grp, cylAlongX(0.532, 0.522, 7.45, 7.95, 48), epoxyBlackMat);
  addShadowMesh(grp, torusAlongX(0.532, 0.020, 7.58, 12, 48), emeraldMetalMat);
  addShadowMesh(grp, torusAlongX(0.528, 0.020, 7.76, 12, 48), emeraldMetalMat);

  return grp;
}

/* ----------------------------------------------------- V-JOINT & 9 guides */

function buildVJointFerrule(materials) {
  const grp = new T.Group();
  grp.name = 'vJointFerrule';
  const rBase = blankRadiusAt(FERRULE_U);

  // Stepped glossy piano-black V-JOINT alpha collar (female rear step -> male front entry)
  addShadowMesh(
    grp,
    latheAlongX([
      [-0.56, rBase + 0.008],
      [-0.50, rBase + 0.056],
      [0.02, rBase + 0.054],
      [0.05, rBase + 0.030],
      [0.88, rBase + 0.026],
      [0.94, rBase + 0.006],
    ], 36),
    materials.pianoBlackMat
  );

  // Twin emerald-teal pinstripes flanking the V-JOINT alpha seam
  addShadowMesh(grp, torusAlongX(rBase + 0.056, 0.015, -0.40, 10, 36), materials.emeraldMetalMat);
  addShadowMesh(grp, torusAlongX(rBase + 0.055, 0.015, -0.26, 10, 36), materials.emeraldMetalMat);
  addShadowMesh(grp, torusAlongX(rBase + 0.029, 0.014, 0.62, 10, 36), materials.emeraldMetalMat);
  addShadowMesh(grp, torusAlongX(rBase + 0.028, 0.014, 0.76, 10, 36), materials.emeraldMetalMat);

  return grp;
}

function addThreadWrapWithPinstripes(parent, x0, x1, rBlank, materials) {
  const rWrap = rBlank + 0.028;
  addShadowMesh(
    parent,
    latheAlongX([
      [x0 - 0.04, rBlank + 0.004],
      [x0, rWrap],
      [x1, rWrap],
      [x1 + 0.04, rBlank + 0.004],
    ], 28),
    materials.epoxyBlackMat
  );
  // Twin emerald-teal decorative trim pinstripes
  const p1 = x0 + 0.09;
  const p2 = x0 + Math.min(0.21, (x1 - x0) * 0.34);
  const tube = Math.max(0.010, rBlank * 0.042);
  addShadowMesh(parent, torusAlongX(rWrap + 0.003, tube, p1, 8, 28), materials.emeraldMetalMat);
  addShadowMesh(parent, torusAlongX(rWrap + 0.003, tube, p2, 8, 28), materials.emeraldMetalMat);
}

function buildGuideMesh(spec, materials) {
  const grp = new T.Group();
  const rBlank = blankRadiusAt(spec.u);
  const { ringR, standoff, tubeR, linerR, wrapLen, ringForward } = spec;

  if (spec.type === 'strip') {
    // Guide 0: Large double-foot marbled carbon AGS stripping guide
    const ringGrp = new T.Group();
    ringGrp.position.set(ringForward, -standoff, 0);
    ringGrp.rotation.z = 0.16; // anti-tangle forward K-rake
    addShadowMesh(ringGrp, torusAlongX(ringR, tubeR, 0, 14, 40), materials.agsMat);
    addShadowMesh(ringGrp, torusAlongX(ringR - tubeR * 0.52, linerR, 0, 12, 40), materials.sicMat);
    grp.add(ringGrp);

    // Double-foot sculpted marbled carbon frame legs (rear high arch + front stabilizing bridge)
    const legR = 0.068;
    const frontLegR = 0.052;
    [-1, 1].forEach((side) => {
      // Rear twin main carbon struts sweeping back to rear foot
      const rearLeg = tubeAlongPoints([
        [0.02, -standoff + ringR * 0.74, side * ringR * 0.64],
        [-0.36, -standoff * 0.56, side * ringR * 0.48],
        [-0.95, -rBlank - 0.16, side * 0.22],
        [-1.58, -rBlank - 0.01, side * 0.04],
      ], legR, 14, 8);
      addShadowMesh(grp, rearLeg, materials.agsMat);

      // Front twin stabilizing struts sweeping forward to front foot
      const frontLeg = tubeAlongPoints([
        [0.06, -standoff + ringR * 0.62, side * ringR * 0.54],
        [0.44, -standoff * 0.58, side * ringR * 0.34],
        [0.88, -rBlank - 0.14, side * 0.16],
        [1.26, -rBlank - 0.01, side * 0.04],
      ], frontLegR, 12, 8);
      addShadowMesh(grp, frontLeg, materials.agsMat);
    });

    // Sculpted rear & front foot pads + glossy black epoxy wraps + twin emerald pinstripes
    addShadowMesh(grp, cylAlongX(0.065, 0.055, -2.05, -1.28, 12), materials.agsMat, [0, -rBlank - 0.01, 0]);
    addShadowMesh(grp, cylAlongX(0.055, 0.065, 0.96, 1.62, 12), materials.agsMat, [0, -rBlank - 0.01, 0]);
    addThreadWrapWithPinstripes(grp, -2.14, -1.26, rBlank, materials);
    addThreadWrapWithPinstripes(grp, 0.94, 1.68, rBlank, materials);
    return grp;
  }

  if (spec.type === 'tip') {
    // Guide 8: Bright silver Fuji Titanium SiC tip-top guide
    // Tapered titanium sleeve slipping cleanly over the carbon tip
    addShadowMesh(
      grp,
      latheAlongX([
        [-0.64, rBlank + 0.036],
        [-0.12, rBlank + 0.032],
        [0.14, rBlank + 0.022],
        [0.20, 0.001],
      ], 28),
      materials.titaniumMat
    );
    // Micro epoxy & emerald-teal trim accent right behind tip-top barrel
    addThreadWrapWithPinstripes(grp, -0.92, -0.62, rBlank, materials);

    // Silver titanium tip-top ring housing + dark SiC ceramic insert ring
    const ringGrp = new T.Group();
    ringGrp.position.set(ringForward, -standoff, 0);
    ringGrp.rotation.z = 0.10;
    addShadowMesh(ringGrp, torusAlongX(ringR, tubeR, 0, 12, 32), materials.titaniumMat);
    addShadowMesh(ringGrp, torusAlongX(ringR - tubeR * 0.55, linerR, 0, 10, 32), materials.sicMat);
    grp.add(ringGrp);

    // Anti-tangle sloped titanium side bridge struts from barrel to ring
    [-1, 1].forEach((side) => {
      const bridge = tubeAlongPoints([
        [-0.24, -rBlank - 0.01, side * (rBlank * 0.72)],
        [-0.02, -standoff * 0.52, side * (ringR * 0.72)],
        [ringForward, -standoff + ringR * 0.45, side * (ringR * 0.88)],
      ], 0.028, 10, 8);
      addShadowMesh(grp, bridge, materials.titaniumMat);
    });
    return grp;
  }

  // Guides 1..7: Graduated single-foot dark carbon AGS anti-tangle guides
  const ringGrp = new T.Group();
  ringGrp.position.set(ringForward, -standoff, 0);
  ringGrp.rotation.z = 0.20; // signature forward-swept anti-tangle AGS angle
  addShadowMesh(ringGrp, torusAlongX(ringR, tubeR, 0, 12, 32), materials.agsMat);
  addShadowMesh(ringGrp, torusAlongX(ringR - tubeR * 0.52, linerR, 0, 10, 32), materials.sicMat);
  grp.add(ringGrp);

  const legRadius = Math.max(0.024, tubeR * 0.68);
  const footAnchorX = -wrapLen * 0.55;
  [-1, 1].forEach((side) => {
    const leg = tubeAlongPoints([
      [0.01, -standoff + ringR * 0.76, side * ringR * 0.58],
      [footAnchorX * 0.42, -standoff * 0.55 - rBlank * 0.35, side * ringR * 0.34],
      [footAnchorX, -rBlank - 0.015, side * 0.03],
    ], legRadius, 10, 7);
    addShadowMesh(grp, leg, materials.agsMat);
  });

  // Glossy black epoxy single-foot thread wrap + twin emerald-teal pinstripes
  addThreadWrapWithPinstripes(grp, -wrapLen - 0.04, -0.06, rBlank, materials);
  return grp;
}

/* ----------------------------------------------------------- main factory */

/**
 * Creates the 3D Daiwa 24 Emeraldas AIR 83ML eging rod mounted in `root` (initially hidden).
 * Dynamically bends the blank, V-JOINT alpha ferrule, cartouche decal, and all 9 guides
 * in-place with zero per-frame heap allocations.
 *
 * @param {THREE.Object3D} root
 */
export function createEmeraldasRod(root, opts = {}) {
  const isTunaRod = opts && opts.style === 'tuna-casting';
  const originX = Number.isFinite(opts && opts.originX) ? opts.originX : ROD_ORIGIN_X;
  const originY = Number.isFinite(opts && opts.originY) ? opts.originY : ROD_ORIGIN_Y;
  const lengthCm = Number.isFinite(opts && opts.lengthCm) ? opts.lengthCm : (isTunaRod ? 92 : ROD_LENGTH_CM);
  const loadScaleKgf = Number.isFinite(opts && opts.loadScaleKgf) ? opts.loadScaleKgf : (isTunaRod ? 13.5 : undefined);
  const blankScale = isTunaRod ? 1.28 : 1.0;

  const rodGroup = new T.Group();
  rodGroup.name = isTunaRod ? 'oceaPluggerS82XH' : 'emeraldasRod83ML';
  rodGroup.visible = false;
  root.add(rodGroup);

  // Shared materials (DoubleSide throughout to stay cleanly shaded under root.scale.z = -1)
  const evaBump = getEvaBumpTex();
  const x45 = getX45CarbonTextures();
  const agsTex = getAgsCarbonTex();

  const splitCarbonMap = x45.map.clone();
  splitCarbonMap.needsUpdate = true;
  splitCarbonMap.repeat.set(2, 3.2);

  const splitCarbonBump = x45.bumpMap.clone();
  splitCarbonBump.needsUpdate = true;
  splitCarbonBump.repeat.set(2, 3.2);

  const materials = {
    evaMat: new T.MeshPhysicalMaterial({
      color: 0x17191c,
      metalness: 0.02,
      roughness: 0.90,
      bumpMap: evaBump,
      bumpScale: 0.024,
      side: T.DoubleSide,
    }),
    splitCarbonMat: new T.MeshPhysicalMaterial({
      color: 0xffffff,
      map: splitCarbonMap,
      bumpMap: splitCarbonBump,
      bumpScale: 0.008,
      metalness: 0.24,
      roughness: 0.46,
      clearcoat: 0.28,
      clearcoatRoughness: 0.34,
      side: T.DoubleSide,
    }),
    blankCarbonMat: new T.MeshPhysicalMaterial({
      color: isTunaRod ? 0x1c3154 : 0xffffff,
      map: x45.map,
      bumpMap: x45.bumpMap,
      bumpScale: 0.009,
      metalness: isTunaRod ? 0.56 : 0.24,
      roughness: isTunaRod ? 0.34 : 0.46,
      clearcoat: isTunaRod ? 0.62 : 0.28,
      clearcoatRoughness: 0.26,
      side: T.DoubleSide,
    }),
    cartoucheMat: new T.MeshPhysicalMaterial({
      color: isTunaRod ? 0x192a47 : 0xffffff,
      map: isTunaRod ? null : getCartoucheDecalTex(),
      metalness: isTunaRod ? 0.72 : 0.22,
      roughness: isTunaRod ? 0.28 : 0.36,
      clearcoat: 0.62,
      clearcoatRoughness: 0.18,
      side: T.DoubleSide,
    }),
    pianoBlackMat: new T.MeshPhysicalMaterial({
      color: isTunaRod ? 0x0e192c : 0x101318,
      metalness: 0.24,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      side: T.DoubleSide,
    }),
    epoxyBlackMat: new T.MeshPhysicalMaterial({
      color: isTunaRod ? 0x101c30 : 0x0d1014,
      metalness: 0.18,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      side: T.DoubleSide,
    }),
    emeraldMetalMat: new T.MeshPhysicalMaterial({
      color: isTunaRod ? 0xdcb760 : 0x00a896,
      emissive: isTunaRod ? 0x3b2c0a : 0x002420,
      emissiveIntensity: 0.24,
      metalness: 0.92,
      roughness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.10,
      side: T.DoubleSide,
    }),
    emeraldGlowMat: new T.MeshPhysicalMaterial({
      color: isTunaRod ? 0xf2d488 : 0x00baa6,
      emissive: isTunaRod ? 0x543c0c : 0x003a34,
      emissiveIntensity: 0.36,
      metalness: 0.94,
      roughness: 0.15,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      side: T.DoubleSide,
    }),
    darkThreadMat: new T.MeshPhysicalMaterial({
      color: 0x1e2228,
      metalness: 0.58,
      roughness: 0.42,
      side: T.DoubleSide,
    }),
    airSensorMat: new T.MeshPhysicalMaterial({
      color: 0xffffff,
      map: getAirSensorBadgeTex(),
      metalness: 0.55,
      roughness: 0.24,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
      side: T.DoubleSide,
    }),
    agsMat: new T.MeshPhysicalMaterial({
      color: 0xd8dfe6,
      map: agsTex,
      metalness: 0.36,
      roughness: 0.26,
      clearcoat: 0.86,
      clearcoatRoughness: 0.12,
      side: T.DoubleSide,
    }),
    sicMat: new T.MeshPhysicalMaterial({
      color: 0x191d23,
      metalness: 0.88,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      side: T.DoubleSide,
    }),
    titaniumMat: new T.MeshPhysicalMaterial({
      color: 0xe6ecf2,
      metalness: 0.96,
      roughness: 0.16,
      clearcoat: 0.32,
      clearcoatRoughness: 0.10,
      side: T.DoubleSide,
    }),
  };

  // 1. Rigid butt grip, split grip, palm grip, reel seat, and front-locking nut
  const handleSeat = buildHandleAndSeat(materials);
  if (isTunaRod) {
    const seatScaleX = 1.22;
    const seatScaleYZ = 1.24;
    handleSeat.scale.set(seatScaleX, seatScaleYZ, seatScaleYZ);
    handleSeat.position.set(originX - ROD_ORIGIN_X * seatScaleX, originY, 0);
  }
  rodGroup.add(handleSeat);

  // 2. Dynamic flexible blank mesh (u in [0, 1], x = 8.0 -> 82.0 when straight)
  const blankTube = createDynamicTubeGeo(BLANK_SEGMENTS, BLANK_RADIAL, 1);
  const blankMesh = new T.Mesh(blankTube.geo, materials.blankCarbonMat);
  blankMesh.name = 'flexibleBlank';
  blankMesh.castShadow = true;
  blankMesh.receiveShadow = true;
  blankMesh.frustumCulled = false;
  rodGroup.add(blankMesh);

  // 3. Conforming flexible cartouche decal sleeve ("Emeraldas AIR 83ML", x ~ 8.15 .. 16.73)
  const cartoucheTube = createDynamicTubeGeo(CARTOUCHE_SEGMENTS, BLANK_RADIAL, 1);
  const cartoucheMesh = new T.Mesh(cartoucheTube.geo, materials.cartoucheMat);
  cartoucheMesh.name = 'blankCartouche';
  cartoucheMesh.castShadow = true;
  cartoucheMesh.receiveShadow = true;
  cartoucheMesh.frustumCulled = false;
  rodGroup.add(cartoucheMesh);

  // 4. V-JOINT alpha ferrule collar at u = 0.48
  const ferruleGroup = buildVJointFerrule(materials);
  rodGroup.add(ferruleGroup);

  // 5. 9 authentic guides along the flexible blank
  const guideGroups = GUIDE_SPECS.map((spec, idx) => {
    const g = buildGuideMesh(spec, materials);
    g.name = `rodGuide_${idx}`;
    rodGroup.add(g);
    return g;
  });

  // Pre-allocated radial trig lookup tables & per-frame scratch buffers (ZERO heap allocations per frame!)
  const cosPhi = new Float32Array(BLANK_RADIAL + 1);
  const sinPhi = new Float32Array(BLANK_RADIAL + 1);
  for (let j = 0; j <= BLANK_RADIAL; j++) {
    const phi = (j / BLANK_RADIAL) * Math.PI * 2;
    cosPhi[j] = Math.cos(phi);
    sinPhi[j] = Math.sin(phi);
  }

  const blankRadii = new Float32Array(BLANK_SEGMENTS + 1);
  for (let i = 0; i <= BLANK_SEGMENTS; i++) {
    blankRadii[i] = blankRadiusAt(i / BLANK_SEGMENTS) * blankScale;
  }

  const cartoucheUs = new Float32Array(CARTOUCHE_SEGMENTS + 1);
  const cartoucheRadii = new Float32Array(CARTOUCHE_SEGMENTS + 1);
  for (let i = 0; i <= CARTOUCHE_SEGMENTS; i++) {
    const u = CARTOUCHE_U0 + (i / CARTOUCHE_SEGMENTS) * (CARTOUCHE_U1 - CARTOUCHE_U0);
    cartoucheUs[i] = u;
    cartoucheRadii[i] = blankRadiusAt(u) * blankScale + 0.007;
  }

  const curveBuf = computeRodCurve({
    pullKgf: 0,
    lateralPull: 0,
    segments: BLANK_SEGMENTS,
    lengthCm,
    originX,
    originY,
    loadScaleKgf,
  });
  const sampleBuf = { x: 0, y: 0, z: 0, tx: 1, ty: 0, tz: 0, nx: 0, ny: -1, nz: 0 };
  const dynState = { load: 0, vel: 0 };
  const curveParams = {
    pullKgf: 0,
    lateralPull: 0,
    segments: BLANK_SEGMENTS,
    lengthCm,
    originX,
    originY,
    loadScaleKgf,
    out: curveBuf,
  };

  const guideWaypoints = GUIDE_SPECS.map(() => new T.Vector3());
  const tmpBasisX = new T.Vector3();
  const tmpBasisY = new T.Vector3();
  const tmpBasisZ = new T.Vector3();
  const tmpMat4 = new T.Matrix4();

  let smoothLat = 0;
  let internalElapsed = 0;
  let currentBendAngleDeg = curveBuf.tipAngleDeg;

  // Orthonormal right-handed attachment basis:
  //   local +X = tangent T, local +Y = -N (upward), local +Z = N x T (so straight -> identity!)
  function orientOnCurve(obj, s) {
    tmpBasisX.set(s.tx, s.ty, s.tz);
    tmpBasisY.set(-s.nx, -s.ny, -s.nz);
    tmpBasisZ.crossVectors(tmpBasisX, tmpBasisY);
    tmpMat4.makeBasis(tmpBasisX, tmpBasisY, tmpBasisZ);
    obj.position.set(s.x, s.y, s.z);
    obj.quaternion.setFromRotationMatrix(tmpMat4);
  }

  function writeRing(positions, normals, ringOffset, pt, r) {
    // Binormal B = T x N (points along local -Z = world +Z when straight)
    const bx = pt.ty * pt.nz - pt.tz * pt.ny;
    const by = pt.tz * pt.nx - pt.tx * pt.nz;
    const bz = pt.tx * pt.ny - pt.ty * pt.nx;
    const unx = -pt.nx;
    const uny = -pt.ny;
    const unz = -pt.nz;

    for (let j = 0; j <= BLANK_RADIAL; j++) {
      const c = cosPhi[j];
      const s = sinPhi[j];
      const ux = unx * c + bx * s;
      const uy = uny * c + by * s;
      const uz = unz * c + bz * s;
      const idx = (ringOffset + j) * 3;
      positions[idx] = pt.x + r * ux;
      positions[idx + 1] = pt.y + r * uy;
      positions[idx + 2] = pt.z + r * uz;
      normals[idx] = ux;
      normals[idx + 1] = uy;
      normals[idx + 2] = uz;
    }
  }

  function updateBlankGeometry() {
    const pts = curveBuf.points;
    const ringVerts = BLANK_RADIAL + 1;
    const bPos = blankTube.positions;
    const bNrm = blankTube.normals;

    for (let i = 0; i <= BLANK_SEGMENTS; i++) {
      writeRing(bPos, bNrm, i * ringVerts, pts[i], blankRadii[i]);
    }
    blankTube.posAttr.needsUpdate = true;
    blankTube.nrmAttr.needsUpdate = true;

    const cPos = cartoucheTube.positions;
    const cNrm = cartoucheTube.normals;
    for (let i = 0; i <= CARTOUCHE_SEGMENTS; i++) {
      sampleRodCurve(curveBuf, cartoucheUs[i], sampleBuf);
      writeRing(cPos, cNrm, i * ringVerts, sampleBuf, cartoucheRadii[i]);
    }
    cartoucheTube.posAttr.needsUpdate = true;
    cartoucheTube.nrmAttr.needsUpdate = true;
  }

  function updateAttachments() {
    // V-JOINT alpha ferrule collar
    sampleRodCurve(curveBuf, FERRULE_U, sampleBuf);
    orientOnCurve(ferruleGroup, sampleBuf);

    // 9 guides + exact ring-center waypoints in root local space
    for (let i = 0; i < GUIDE_SPECS.length; i++) {
      const spec = GUIDE_SPECS[i];
      sampleRodCurve(curveBuf, spec.u, sampleBuf);
      orientOnCurve(guideGroups[i], sampleBuf);

      guideWaypoints[i].set(
        sampleBuf.x + spec.ringForward * sampleBuf.tx + spec.standoff * sampleBuf.nx,
        sampleBuf.y + spec.ringForward * sampleBuf.ty + spec.standoff * sampleBuf.ny,
        sampleBuf.z + spec.ringForward * sampleBuf.tz + spec.standoff * sampleBuf.nz
      );
    }
  }

  function setVisible(visible) {
    rodGroup.visible = !!visible;
  }

  function update(params) {
    const p = params || {};
    const dt = Number.isFinite(p.dt) ? Math.max(0, p.dt) : 1 / 60;
    internalElapsed += dt;
    const elapsed = Number.isFinite(p.elapsed) ? p.elapsed : internalElapsed;
    const pullKgf = Number.isFinite(p.pullKgf) ? Math.max(0, p.pullKgf) : 0;
    const effectivePullKgf = Number.isFinite(p.rodPitchDeg)
      ? effectiveRodLoadKgf(pullKgf, p.rodPitchDeg)
      : pullKgf;
    const slipSpeedMs = Number.isFinite(p.slipSpeedMs) ? Math.max(0, p.slipSpeedMs) : 0;
    const fishPos = p.fishPos;

    // 1. Crisp carbon ML spring-mass load dynamics (in-place, zero allocation)
    stepRodDynamics(dynState, effectivePullKgf, dt, dynState);

    // 2. Smooth lateral tracking toward darting fish Z coordinate (in root local space)
    const targetLat =
      fishPos && Number.isFinite(fishPos.z) ? Math.tanh(fishPos.z / 5.0) : 0;
    if (dt > 0) {
      const latBlend = 1 - Math.exp(-Math.min(dt, 0.25) * 7.5);
      smoothLat += (targetLat - smoothLat) * latBlend;
    } else {
      smoothLat = targetLat;
    }

    // 3. Subtle high-frequency tip micro-shiver during drag slip and surging bursts
    const shiverAmp = clamp(
      slipSpeedMs * 0.14 + Math.max(0, pullKgf - 0.5) * 0.025 + Math.abs(dynState.vel) * 0.012,
      0,
      0.26
    );
    const shiverWave =
      Math.sin(elapsed * 29.0) * 0.65 + Math.sin(elapsed * 47.0 + 1.3) * 0.35;
    const latShiver = clamp(slipSpeedMs * 0.032, 0, 0.06) * Math.sin(elapsed * 37.0 + 0.7);

    // 4. Solve inextensible 3D rod spline and deform blank + ferrule + guides in-place
    curveParams.pullKgf = Math.max(0, dynState.load + shiverAmp * shiverWave);
    curveParams.lateralPull = clamp(smoothLat + latShiver, -1, 1);
    computeRodCurve(curveParams);
    currentBendAngleDeg = curveBuf.tipAngleDeg;

    updateBlankGeometry();
    updateAttachments();
  }

  function getGuideWaypoints() {
    return guideWaypoints;
  }

  function getTipPoint(outVec3) {
    const out = outVec3 || new T.Vector3();
    return out.copy(guideWaypoints[guideWaypoints.length - 1]);
  }

  function getBendAngleDeg() {
    return currentBendAngleDeg;
  }

  // Initialize resting curve, blank vertices, guides, and waypoints immediately
  update({ dt: 0, elapsed: 0, pullKgf: 0, slipSpeedMs: 0, fishPos: null });

  return {
    group: rodGroup,
    setVisible,
    update,
    getGuideWaypoints,
    getTipPoint,
    getBendAngleDeg,
  };
}
