import * as T from '../../vendor/three.module.min.js';
import {
  FIGHT_BOATSIDE_M,
  fightDistanceToX,
} from '../physics/kinematics.js';

const SPECIES_PEAK = {
  squid: 1.35,
  bigsquid: 2.75,
  bass: 5.2,
  tuna40: 15.5,
  tuna80: 20.8,
  tuna120: 25.0,
};

function isTunaSpecies(sp) {
  return sp === 'tuna40' || sp === 'tuna80' || sp === 'tuna120';
}

function isFishSpecies(sp) {
  return sp === 'bass' || isTunaSpecies(sp);
}

// Compressed close-in offshore stage mapping for Red Tuna so both the flexing rod/reel
// AND the diving / death-circling 3D Bluefin Tuna stay large, vivid, and dramatic on screen!
function tunaDistanceToX(distM) {
  const d = Math.max(0.4, Number.isFinite(distM) ? distM : 25);
  return 62.0 + Math.pow(d, 0.72) * 6.2;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r <= -Math.PI) r += Math.PI * 2;
  return r;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/* ----------------------------------------------------- procedural textures */

function createWaterSurfaceTexture() {
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 256);

  // Seamless horizontal water band fading smoothly along Z (top/bottom) so it tiles across 100+ m with zero seams
  const base = g.createLinearGradient(0, 0, 0, 256);
  base.addColorStop(0.0, 'rgba(6, 74, 104, 0.0)');
  base.addColorStop(0.16, 'rgba(8, 118, 150, 0.44)');
  base.addColorStop(0.36, 'rgba(18, 174, 198, 0.80)');
  base.addColorStop(0.64, 'rgba(18, 174, 198, 0.80)');
  base.addColorStop(0.84, 'rgba(8, 118, 150, 0.44)');
  base.addColorStop(1.0, 'rgba(6, 74, 104, 0.0)');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 256);

  g.save();
  g.globalCompositeOperation = 'source-atop';

  // Wrapped deep ocean ripple bands (drawn at x-512, x, x+512 for seamless RepeatWrapping)
  g.strokeStyle = 'rgba(4, 68, 92, 0.28)';
  g.lineWidth = 4.0;
  for (let i = 0; i < 16; i++) {
    const cx = (i * 73) % 512;
    const cy = 28 + ((i * 59) % 200);
    const rx = 26 + (i % 5) * 10;
    const ry = 10 + (i % 4) * 5;
    const rot = (i * 0.45) % Math.PI;
    for (let ox = -512; ox <= 512; ox += 512) {
      g.beginPath();
      g.ellipse(cx + ox, cy, rx, ry, rot, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // Wrapped luminous aqua-white caustic highlights
  g.strokeStyle = 'rgba(218, 255, 255, 0.44)';
  g.lineWidth = 2.4;
  for (let i = 0; i < 28; i++) {
    const cx = (i * 61 + 19) % 512;
    const cy = 24 + ((i * 83) % 208);
    const rx = 18 + (i % 6) * 8;
    const ry = 8 + (i % 4) * 4;
    const rot = (i * 0.55) % Math.PI;
    for (let ox = -512; ox <= 512; ox += 512) {
      g.beginPath();
      g.ellipse(cx + ox, cy, rx, ry, rot, 0, Math.PI * 2);
      g.stroke();
    }
  }

  // Wrapped surface glint streaks
  g.fillStyle = 'rgba(235, 255, 255, 0.22)';
  for (let i = 0; i < 20; i++) {
    const cx = (i * 97 + 11) % 512;
    const cy = 34 + ((i * 47) % 188);
    const rx = 14 + (i % 4) * 6;
    const rot = (i % 3) * 0.14 - 0.14;
    for (let ox = -512; ox <= 512; ox += 512) {
      g.beginPath();
      g.ellipse(cx + ox, cy, rx, 3.0, rot, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  tex.repeat.set(14, 1);
  return tex;
}

function createDistanceMarkerTexture(labelText) {
  const c = makeCanvas(128, 56);
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 56);

  // Clean dark translucent pill badge with emerald border
  const r = 14;
  g.beginPath();
  g.moveTo(r + 4, 6);
  g.lineTo(124 - r, 6);
  g.quadraticCurveTo(124, 6, 124, 6 + r);
  g.lineTo(124, 50 - r);
  g.quadraticCurveTo(124, 50, 124 - r, 50);
  g.lineTo(r + 4, 50);
  g.quadraticCurveTo(4, 50, 4, 50 - r);
  g.lineTo(4, 6 + r);
  g.quadraticCurveTo(4, 6, r + 4, 6);
  g.closePath();
  g.fillStyle = 'rgba(7, 22, 32, 0.78)';
  g.fill();
  g.strokeStyle = 'rgba(46, 228, 204, 0.72)';
  g.lineWidth = 2.5;
  g.stroke();

  g.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#dffef9';
  g.fillText(labelText, 64, 29);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function createCausticDiscTexture() {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);

  // Deep marine teal seabed halo that reads clearly on both bright Day Chart and dark Night Sea
  const rad = g.createRadialGradient(128, 128, 14, 128, 128, 124);
  rad.addColorStop(0.0, 'rgba(10, 108, 138, 0.62)');
  rad.addColorStop(0.48, 'rgba(8, 78, 110, 0.40)');
  rad.addColorStop(0.80, 'rgba(5, 48, 78, 0.14)');
  rad.addColorStop(1.0, 'rgba(4, 34, 58, 0.0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 256, 256);

  g.save();
  g.globalCompositeOperation = 'source-atop';
  // Luminous cyan-emerald caustic rings
  g.strokeStyle = 'rgba(128, 248, 255, 0.42)';
  g.lineWidth = 2.0;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dist = 20 + (i % 3) * 28;
    const x = 128 + Math.cos(a) * dist;
    const y = 128 + Math.sin(a) * dist;
    const rx = 14 + (i % 4) * 6;
    const ry = 10 + ((i + 2) % 3) * 5;
    g.beginPath();
    g.ellipse(x, y, rx, ry, a * 0.7, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.2;
    const dist = 18 + (i % 3) * 26;
    const x = 128 + Math.cos(a) * dist;
    const y = 128 + Math.sin(a) * dist;
    const r = 13 + (i % 4) * 6;
    const spot = g.createRadialGradient(x, y, 2, x, y, r);
    spot.addColorStop(0, 'rgba(165, 252, 255, 0.42)');
    spot.addColorStop(1, 'rgba(165, 252, 255, 0.0)');
    g.fillStyle = spot;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function createLightBeamTexture() {
  const c = makeCanvas(64, 128);
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 128);

  const vGrad = g.createLinearGradient(0, 0, 0, 128);
  vGrad.addColorStop(0.0, 'rgba(28, 198, 214, 0.0)');
  vGrad.addColorStop(0.10, 'rgba(42, 212, 224, 0.44)');
  vGrad.addColorStop(0.45, 'rgba(24, 178, 200, 0.24)');
  vGrad.addColorStop(0.82, 'rgba(14, 134, 166, 0.08)');
  vGrad.addColorStop(1.0, 'rgba(10, 100, 132, 0.0)');
  g.fillStyle = vGrad;
  g.fillRect(0, 0, 64, 128);

  // Soft horizontal fade so beam sides never look sharp
  g.globalCompositeOperation = 'destination-in';
  const hGrad = g.createLinearGradient(0, 0, 64, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.30, 'rgba(255,255,255,1)');
  hGrad.addColorStop(0.70, 'rgba(255,255,255,1)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  g.fillStyle = hGrad;
  g.fillRect(0, 0, 64, 128);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function createSquidTextures(isBig) {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');

  // Lathe circumference UV: u (x) wraps around X axis with y' = -r*sin(2*PI*u)
  // so dorsal (+Y) is at d = -sin(theta) = +1 (u = 0.75) and ventral (-Y) at d = -1 (u = 0.25).
  // v (y) runs along length from tail tip (y=0) to collar (y=255).
  for (let x = 0; x < 256; x++) {
    const d = -Math.sin((x / 256) * Math.PI * 2); // +1 dorsal, -1 ventral
    const dorsalMix = clamp((d + 1) * 0.5, 0, 1);
    const grad = g.createLinearGradient(0, 0, 0, 256);
    if (isBig) {
      const rTop = lerp(195, 108, dorsalMix) | 0;
      const gTop = lerp(52, 16, dorsalMix) | 0;
      const bTop = lerp(112, 78, dorsalMix) | 0;
      const rMid = lerp(246, 188, dorsalMix) | 0;
      const gMid = lerp(164, 42, dorsalMix) | 0;
      const bMid = lerp(196, 114, dorsalMix) | 0;
      grad.addColorStop(0.0, `rgb(${rTop},${gTop},${bTop})`);
      grad.addColorStop(0.55, `rgb(${rMid},${gMid},${bMid})`);
      grad.addColorStop(1.0, '#ffe3ee');
    } else {
      const rTop = lerp(206, 178, dorsalMix) | 0;
      const gTop = lerp(234, 214, dorsalMix) | 0;
      const bTop = lerp(242, 228, dorsalMix) | 0;
      const rMid = lerp(250, 240, dorsalMix) | 0;
      const gMid = lerp(238, 206, dorsalMix) | 0;
      const bMid = lerp(244, 220, dorsalMix) | 0;
      grad.addColorStop(0.0, `rgb(${rTop},${gTop},${bTop})`);
      grad.addColorStop(0.58, `rgb(${rMid},${gMid},${bMid})`);
      grad.addColorStop(1.0, '#fbf6f8');
    }
    g.fillStyle = grad;
    g.fillRect(x, 0, 1, 256);
  }

  // Subtle translucent muscle bands along mantle length
  for (let y = 12; y < 248; y += 16) {
    g.fillStyle = isBig ? 'rgba(255, 190, 225, 0.08)' : 'rgba(255, 255, 255, 0.16)';
    g.fillRect(0, y, 256, 5);
  }

  // Deterministic pseudo-random chromatophore spots (denser on dorsal side)
  let seed = isBig ? 9137 : 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const count = isBig ? 260 : 210;
  for (let i = 0; i < count; i++) {
    const x = rand() * 256;
    const y = 16 + rand() * 224;
    const d = -Math.sin((x / 256) * Math.PI * 2);
    const dorsalWeight = 0.45 + 0.55 * clamp((d + 1) * 0.5, 0, 1);
    const r = ((isBig ? 2.0 : 1.5) + rand() * (isBig ? 4.6 : 3.2)) * dorsalWeight;
    const pick = rand();
    if (isBig) {
      if (pick < 0.42) g.fillStyle = 'rgba(255, 58, 128, 0.66)';
      else if (pick < 0.74) g.fillStyle = 'rgba(28, 244, 190, 0.68)';
      else g.fillStyle = 'rgba(130, 32, 165, 0.58)';
    } else {
      if (pick < 0.48) g.fillStyle = 'rgba(232, 108, 134, 0.52)';
      else if (pick < 0.78) g.fillStyle = 'rgba(64, 212, 218, 0.46)';
      else g.fillStyle = 'rgba(235, 152, 84, 0.42)';
    }
    g.beginPath();
    g.ellipse(x, y, r, r * 0.75, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;

  // Emissive bioluminescent chromatophore map (flashes with surges)
  const ec = makeCanvas(256, 256);
  const eg = ec.getContext('2d');
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, 256, 256);

  const glowCount = isBig ? 96 : 44;
  for (let i = 0; i < glowCount; i++) {
    const x = rand() * 256;
    const y = 24 + rand() * 212;
    const r = (isBig ? 4.5 : 3.0) + rand() * (isBig ? 7.5 : 5.0);
    const glow = eg.createRadialGradient(x, y, 0.5, x, y, r);
    if (isBig) {
      const emerald = i % 2 === 0;
      glow.addColorStop(0, emerald ? 'rgba(42, 255, 206, 0.95)' : 'rgba(255, 56, 152, 0.92)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      const cyan = i % 2 === 0;
      glow.addColorStop(0, cyan ? 'rgba(92, 240, 255, 0.75)' : 'rgba(255, 134, 168, 0.72)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    eg.fillStyle = glow;
    eg.beginPath();
    eg.arc(x, y, r, 0, Math.PI * 2);
    eg.fill();
  }

  // Flowing dorsal bioluminescent stripes for Big Squid (centered near u = 0.75, x = 192)
  if (isBig) {
    eg.strokeStyle = 'rgba(46, 255, 212, 0.62)';
    eg.lineWidth = 4;
    for (let s = -1; s <= 1; s++) {
      eg.beginPath();
      const bx = 192 + s * 30;
      for (let y = 20; y <= 236; y += 12) {
        const px = bx + Math.sin(y * 0.06 + s) * 8;
        if (y === 20) eg.moveTo(px, y);
        else eg.lineTo(px, y);
      }
      eg.stroke();
    }
  }

  const emissiveMap = new T.CanvasTexture(ec);
  emissiveMap.colorSpace = T.SRGBColorSpace;
  emissiveMap.wrapS = T.RepeatWrapping;

  return { map, emissiveMap };
}

function createEgiTexture(isBig) {
  const c = makeCanvas(256, 128);
  const g = c.getContext('2d');

  // u (x) wraps around circumference: d = -sin(2*PI*u) -> +1 dorsal (+Y), -1 ventral (-Y)
  for (let x = 0; x < 256; x++) {
    const d = -Math.sin((x / 256) * Math.PI * 2);
    let r, gr, b;
    if (isBig) {
      if (d > 0.15) {
        const t = (d - 0.15) / 0.85;
        r = lerp(255, 255, t);
        gr = lerp(116, 26, t);
        b = lerp(64, 122, t);
      } else if (d > -0.25) {
        const t = (d + 0.25) / 0.4;
        r = lerp(248, 255, t);
        gr = lerp(228, 116, t);
        b = lerp(74, 64, t);
      } else {
        const t = (-d - 0.25) / 0.75;
        r = lerp(248, 184, t);
        gr = lerp(228, 255, t);
        b = lerp(74, 60, t);
      }
    } else {
      if (d > 0.15) {
        const t = (d - 0.15) / 0.85;
        r = lerp(255, 255, t);
        gr = lerp(142, 68, t);
        b = lerp(38, 38, t);
      } else if (d > -0.25) {
        const t = (d + 0.25) / 0.4;
        r = lerp(236, 255, t);
        gr = lerp(252, 142, t);
        b = lerp(64, 38, t);
      } else {
        const t = (-d - 0.25) / 0.75;
        r = lerp(236, 166, t);
        gr = lerp(252, 255, t);
        b = lerp(64, 78, t);
      }
    }
    g.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`;
    g.fillRect(x, 0, 1, 128);
  }

  // Classic chevron shrimp stripes spaced along length (v / canvas Y) across dorsal & upper flanks
  g.strokeStyle = isBig ? 'rgba(84, 12, 54, 0.62)' : 'rgba(136, 24, 14, 0.54)';
  g.lineWidth = 4.5;
  for (let y = 18; y < 116; y += 18) {
    g.beginPath();
    g.moveTo(118, y + 6);
    g.lineTo(192, y - 6);
    g.lineTo(256, y + 6);
    g.stroke();
    g.beginPath();
    g.moveTo(0, y + 6);
    g.lineTo(14, y + 8);
    g.stroke();
  }

  // Iridescent metallic lateral tape stripe on both flanks (u = 0, 0.5, 1.0)
  [0, 128, 256].forEach((fx) => {
    const tape = g.createLinearGradient(fx - 10, 0, fx + 10, 0);
    tape.addColorStop(0, 'rgba(255, 255, 255, 0.0)');
    tape.addColorStop(0.5, 'rgba(255, 255, 232, 0.68)');
    tape.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    g.fillStyle = tape;
    g.fillRect(fx - 10, 0, 20, 128);
  });

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  return tex;
}

function createSeaBassTexture() {
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');

  // After latheAlongX (rotateZ(-PI/2)), y' = -r*sin(theta),
  // so d = -sin(theta) is +1 at dorsal (+Y) and -1 at ventral (-Y).
  for (let x = 0; x < 256; x++) {
    const theta = (x / 256) * Math.PI * 2;
    const d = -Math.sin(theta);
    let r, gr, b;
    if (d > 0.25) {
      const t = (d - 0.25) / 0.75;
      r = lerp(142, 34, t);
      gr = lerp(162, 58, t);
      b = lerp(176, 86, t);
    } else if (d > -0.25) {
      const t = (d + 0.25) / 0.5;
      r = lerp(218, 142, t);
      gr = lerp(228, 162, t);
      b = lerp(236, 176, t);
    } else {
      const t = (-d - 0.25) / 0.75;
      r = lerp(218, 246, t);
      gr = lerp(228, 249, t);
      b = lerp(236, 252, t);
    }
    g.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`;
    g.fillRect(x, 0, 1, 256);
  }

  // Crisp overlapping diamond scale shimmer
  g.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  g.lineWidth = 1.2;
  const stepX = 12;
  const stepY = 12;
  for (let row = 0; row < 256 / stepY + 1; row++) {
    const offset = (row % 2) * (stepX * 0.5);
    for (let col = -1; col < 256 / stepX + 2; col++) {
      const cx = col * stepX + offset;
      const cy = row * stepY;
      g.beginPath();
      g.arc(cx, cy, 5.8, -0.4, Math.PI + 0.4);
      g.stroke();
    }
  }

  // Subtle dark sea bass lateral line on both flanks (u ≈ 0 and u ≈ 0.5)
  const flanks = [0, 128, 256];
  flanks.forEach((fx) => {
    const lg = g.createLinearGradient(fx - 7, 0, fx + 7, 0);
    lg.addColorStop(0.0, 'rgba(28, 48, 66, 0.0)');
    lg.addColorStop(0.5, 'rgba(34, 58, 78, 0.52)');
    lg.addColorStop(1.0, 'rgba(28, 48, 66, 0.0)');
    g.fillStyle = lg;
    g.fillRect(fx - 7, 0, 14, 256);
  });

  // Subtle teal iridescence glint along upper flank
  [36, 92, 164, 220].forEach((fx) => {
    const sg = g.createLinearGradient(fx - 12, 0, fx + 12, 0);
    sg.addColorStop(0.0, 'rgba(78, 212, 224, 0.0)');
    sg.addColorStop(0.5, 'rgba(116, 232, 240, 0.18)');
    sg.addColorStop(1.0, 'rgba(78, 212, 224, 0.0)');
    g.fillStyle = sg;
    g.fillRect(fx - 12, 0, 24, 256);
  });

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  return tex;
}

/* ------------------------------------------------------- geometry builders */

function latheAlongX(pts, seg = 36) {
  // pts: [x, radius]
  const v2 = pts.map((p) => new T.Vector2(Math.max(0.001, p[1]), p[0]));
  const geo = new T.LatheGeometry(v2, seg);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createExtrudedFin(shapePts, thickness = 0.06, bevel = 0.015) {
  const shape = new T.Shape();
  shape.moveTo(shapePts[0][0], shapePts[0][1]);
  for (let i = 1; i < shapePts.length; i++) {
    shape.lineTo(shapePts[i][0], shapePts[i][1]);
  }
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function createGlossyEye(radius, irisHex, rimHex) {
  const g = new T.Group();
  const socket = new T.Mesh(
    new T.SphereGeometry(radius * 1.06, 18, 14),
    new T.MeshPhysicalMaterial({
      color: rimHex,
      roughness: 0.25,
      metalness: 0.25,
      clearcoat: 0.8,
    })
  );
  socket.scale.set(1.0, 1.0, 0.72);
  g.add(socket);

  const iris = new T.Mesh(
    new T.SphereGeometry(radius * 0.84, 18, 14),
    new T.MeshPhysicalMaterial({
      color: irisHex,
      emissive: irisHex,
      emissiveIntensity: 0.16,
      roughness: 0.14,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );
  iris.position.z = radius * 0.24;
  iris.scale.set(0.95, 0.95, 0.66);
  g.add(iris);

  const pupil = new T.Mesh(
    new T.SphereGeometry(radius * 0.46, 14, 12),
    new T.MeshPhysicalMaterial({
      color: 0x070a10,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );
  pupil.position.z = radius * 0.54;
  pupil.scale.set(0.86, 1.02, 0.55);
  g.add(pupil);

  // Tiny crisp catchlight glint
  const glint = new T.Mesh(
    new T.SphereGeometry(radius * 0.16, 8, 8),
    new T.MeshBasicMaterial({ color: 0xffffff })
  );
  glint.position.set(radius * 0.2, radius * 0.24, radius * 0.74);
  g.add(glint);

  return g;
}

/* ----------------------------------------------------------- Egi squid jig */

function buildEgiJig(isBig) {
  const egi = new T.Group();
  const tex = createEgiTexture(isBig);

  // Classic shrimp-profile Egi body running from nose (-2.35) to crown (+0.05)
  // Oriented with tow-eye at -X (facing the reel) and umbrella hooks at +X (gripped by tentacles)
  const bodyPts = [
    [-2.25, 0.04],
    [-2.05, 0.19],
    [-1.70, 0.34],
    [-1.25, 0.37],
    [-0.75, 0.30],
    [-0.35, 0.21],
    [-0.08, 0.14],
    [0.02, 0.06],
  ];
  const bodyGeo = latheAlongX(bodyPts, 28);
  // Subtle shrimp-back arch
  const bp = bodyGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i);
    const y = bp.getY(i);
    const z = bp.getZ(i);
    const u = clamp((x + 2.25) / 2.27, 0, 1);
    const arch = Math.sin(u * Math.PI) * 0.18;
    bp.setXYZ(i, x, y * 1.04 + arch, z * 0.72);
  }
  bodyGeo.computeVertexNormals();

  const bodyMat = new T.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  egi.add(bodyMesh);

  // Shiny keel sinker weight under chin
  const sinkerShape = [
    [-1.92, -0.14],
    [-1.46, -0.12],
    [-1.32, -0.44],
    [-1.68, -0.52],
    [-1.94, -0.34],
  ];
  const sinkerMat = new T.MeshPhysicalMaterial({
    color: 0xdce4ea,
    metalness: 0.95,
    roughness: 0.18,
    clearcoat: 0.5,
  });
  const sinker = new T.Mesh(createExtrudedFin(sinkerShape, 0.14, 0.03), sinkerMat);
  egi.add(sinker);

  // Side feather tufts (bright chartreuse/white)
  const featherMat = new T.MeshStandardMaterial({
    color: isBig ? 0xffe44d : 0xd8ff48,
    emissive: isBig ? 0x3a2800 : 0x243800,
    roughness: 0.55,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });
  const featherGeo = createExtrudedFin(
    [
      [0, 0],
      [0.44, 0.18],
      [0.54, 0.06],
      [0.42, -0.12],
      [0.06, -0.05],
    ],
    0.02,
    0
  );
  [-1, 1].forEach((side) => {
    const f = new T.Mesh(featherGeo, featherMat);
    f.position.set(-1.55, 0.05, side * 0.25);
    f.rotation.y = side * -0.48;
    f.rotation.x = side * 0.25;
    egi.add(f);
  });

  // Lure eyes
  [-1, 1].forEach((side) => {
    const eye = createGlossyEye(0.11, isBig ? 0x3ef0ff : 0xffd22e, 0xff2a2a);
    eye.position.set(-1.86, 0.14, side * 0.18);
    if (side < 0) eye.rotation.y = Math.PI;
    egi.add(eye);
  });

  // Twin stainless umbrella hook crowns (kanna) at tail (+X end)
  const hookMat = new T.MeshPhysicalMaterial({
    color: 0xe6eef4,
    metalness: 0.96,
    roughness: 0.16,
  });
  const prongGeo = new T.ConeGeometry(0.018, 0.28, 6);
  const collarGeo = new T.CylinderGeometry(0.09, 0.11, 0.12, 14);
  collarGeo.rotateZ(Math.PI / 2);

  [0.04, 0.24].forEach((cx, ringIdx) => {
    const ringGrp = new T.Group();
    ringGrp.position.set(cx, 0.03, 0);
    ringGrp.add(new T.Mesh(collarGeo, hookMat));
    const nProngs = 8;
    for (let p = 0; p < nProngs; p++) {
      const a = (p / nProngs) * Math.PI * 2 + ringIdx * 0.2;
      const prong = new T.Mesh(prongGeo, hookMat);
      const rOut = 0.16;
      // Angle radially outward and slightly backward toward Egi head (-X) like real kanna barbs
      prong.position.set(0.06, rOut, 0);
      prong.rotation.z = 0.95;
      const holder = new T.Group();
      holder.rotation.x = a;
      holder.add(prong);
      ringGrp.add(holder);
    }
    egi.add(ringGrp);
  });

  // Front stainless tow-eye ring at nose (-X)
  const eyeRing = new T.Mesh(new T.TorusGeometry(0.10, 0.026, 8, 20), hookMat);
  eyeRing.position.set(-2.34, 0.02, 0);
  egi.add(eyeRing);

  const attachMarker = new T.Object3D();
  attachMarker.position.set(-2.43, 0.02, 0);
  egi.add(attachMarker);

  return { group: egi, attachMarker };
}

/* ----------------------------------------------------- squid / big squid */

function buildSquidRig(isBig) {
  const rig = new T.Group();
  const scaleFactor = isBig ? 1.48 : 1.0;
  rig.scale.setScalar(scaleFactor);

  const { map: mantleTex, emissiveMap: mantleEmissive } = createSquidTextures(isBig);

  // Mantle group (points toward +X, jetting mantle-first!)
  const mantlePivot = new T.Group();
  rig.add(mantlePivot);

  const mantlePts = [
    [0.12, 0.72],
    [0.24, 0.80],
    [0.65, 0.90],
    [1.45, 0.98],
    [2.35, 0.93],
    [3.25, 0.76],
    [4.05, 0.50],
    [4.62, 0.24],
    [4.96, 0.04],
  ];
  const mantleGeo = latheAlongX(mantlePts, 36);
  const mantleMat = new T.MeshPhysicalMaterial({
    map: mantleTex,
    emissive: isBig ? 0xff44aa : 0x58e4ff,
    emissiveMap: mantleEmissive,
    emissiveIntensity: isBig ? 0.35 : 0.16,
    roughness: 0.2,
    metalness: 0.04,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
    sheen: 0.72,
    sheenColor: new T.Color(isBig ? 0x3ef8d4 : 0x8ef5ff),
    sheenRoughness: 0.35,
    transparent: true,
    opacity: isBig ? 0.94 : 0.91,
  });
  const mantleMesh = new T.Mesh(mantleGeo, mantleMat);
  mantleMesh.scale.set(1.0, 0.80, 1.0);
  mantleMesh.castShadow = true;
  mantlePivot.add(mantleMesh);

  // Subtle translucent inner glow core so pearl mantle looks organic under light
  const coreGeo = latheAlongX(
    [
      [0.45, 0.48],
      [1.6, 0.62],
      [3.0, 0.46],
      [4.2, 0.18],
    ],
    20
  );
  const coreMat = new T.MeshStandardMaterial({
    color: isBig ? 0x3a0c2c : 0xffeef4,
    emissive: isBig ? 0x220830 : 0x264454,
    emissiveIntensity: 0.3,
    roughness: 0.65,
  });
  const coreMesh = new T.Mesh(coreGeo, coreMat);
  coreMesh.scale.set(1.0, 0.72, 0.85);
  mantlePivot.add(coreMesh);

  // Full-length Aori-ika undulating ribbon side fins (left +Z and right -Z)
  const finSegsX = 18;
  const finSegsW = 4;
  const finMat = new T.MeshPhysicalMaterial({
    color: isBig ? 0xe0589c : 0xeef8fc,
    emissive: isBig ? 0x168074 : 0x1e5c70,
    emissiveIntensity: isBig ? 0.36 : 0.16,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: isBig ? 0.82 : 0.74,
    side: T.DoubleSide,
  });

  function buildUndulatingFin(side) {
    const pos = [];
    const uv = [];
    const idx = [];
    const baseData = []; // { x, baseY, baseZ, u, v }

    for (let ix = 0; ix <= finSegsX; ix++) {
      const u = ix / finSegsX; // 0 near collar -> 1 near tail tip
      const x = 0.42 + u * 4.52;
      // Approximate mantle radius along x so fin attaches seamlessly
      const mantleR =
        u < 0.3
          ? lerp(0.82, 0.96, u / 0.3)
          : u < 0.7
            ? lerp(0.96, 0.64, (u - 0.3) / 0.4)
            : lerp(0.64, 0.06, (u - 0.7) / 0.3);
      // Graceful teardrop wing-fin width profile (widest around u ≈ 0.55)
      const wingW = Math.pow(Math.sin(u * Math.PI), 0.78) * (isBig ? 1.15 : 0.98);

      for (let iw = 0; iw <= finSegsW; iw++) {
        const v = iw / finSegsW; // 0 at mantle root -> 1 at outer fin edge
        const z = side * (mantleR * 0.92 + v * wingW);
        const y = 0.06 - v * 0.05;
        pos.push(x, y, z);
        uv.push(u, v);
        baseData.push({ x, y, z, u, v });
      }
    }

    const row = finSegsW + 1;
    for (let ix = 0; ix < finSegsX; ix++) {
      for (let iw = 0; iw < finSegsW; iw++) {
        const a = ix * row + iw;
        const b = (ix + 1) * row + iw;
        const c = (ix + 1) * row + (iw + 1);
        const d = ix * row + (iw + 1);
        idx.push(a, b, d, b, c, d);
      }
    }

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const mesh = new T.Mesh(geo, finMat);
    mantlePivot.add(mesh);
    return { geo, baseData, side };
  }

  const fins = [buildUndulatingFin(1), buildUndulatingFin(-1)];

  // Head & siphon group (extends toward -X)
  const headGrp = new T.Group();
  rig.add(headGrp);

  const headMat = new T.MeshPhysicalMaterial({
    color: isBig ? 0xd96696 : 0xf2dce4,
    emissive: isBig ? 0x2c0a22 : 0x16242c,
    emissiveIntensity: 0.18,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const headGeo = latheAlongX(
    [
      [-0.82, 0.36],
      [-0.58, 0.56],
      [-0.18, 0.66],
      [0.24, 0.68],
      [0.42, 0.56],
    ],
    24
  );
  const headMesh = new T.Mesh(headGeo, headMat);
  headMesh.scale.set(1.0, 0.82, 0.98);
  headGrp.add(headMesh);

  // Ventral jet siphon funnel (ink puffs burst from here!)
  const siphonGeo = new T.CylinderGeometry(0.11, 0.20, 0.54, 14);
  siphonGeo.rotateZ(Math.PI / 2 + 0.28);
  const siphon = new T.Mesh(siphonGeo, headMat);
  siphon.position.set(-0.22, -0.52, 0);
  headGrp.add(siphon);

  const siphonMarker = new T.Object3D();
  siphonMarker.position.set(-0.52, -0.58, 0);
  headGrp.add(siphonMarker);

  // Expressive large glossy amber-gold eyes
  [-1, 1].forEach((side) => {
    const eye = createGlossyEye(isBig ? 0.31 : 0.28, isBig ? 0xffa824 : 0xffc63d, isBig ? 0x621848 : 0x564652);
    eye.position.set(-0.26, 0.08, side * 0.56);
    if (side < 0) eye.rotation.y = Math.PI;
    headGrp.add(eye);
  });

  // Egi squid jig held in front of head toward -X
  const egiPivot = new T.Group();
  egiPivot.position.set(-1.35, -0.08, 0);
  headGrp.add(egiPivot);
  const egi = buildEgiJig(isBig);
  egiPivot.add(egi.group);

  // 8 articulated trailing arms + 2 longer feeding tentacles gripping the Egi jig!
  const armMat = new T.MeshPhysicalMaterial({
    color: isBig ? 0xe46b9a : 0xf4cad8,
    emissive: isBig ? 0x280c24 : 0x1c141c,
    emissiveIntensity: 0.2,
    roughness: 0.28,
    clearcoat: 0.72,
  });
  const tentacleClubMat = new T.MeshPhysicalMaterial({
    color: isBig ? 0x32f0c8 : 0xffb2c8,
    emissive: isBig ? 0x106054 : 0x2a141c,
    emissiveIntensity: isBig ? 0.35 : 0.12,
    roughness: 0.26,
    clearcoat: 0.8,
  });

  const arms = [];
  const segLen = [0.68, 0.64, 0.56];
  const armSegGeos = segLen.map((L, idx) => {
    const r0 = 0.11 - idx * 0.028;
    const r1 = 0.082 - idx * 0.025;
    const g = new T.CylinderGeometry(r1, r0, L, 10);
    g.rotateZ(Math.PI / 2); // base at +L/2, tip at -L/2
    g.translate(-L * 0.5, 0, 0);
    return g;
  });

  // 8 primary arms arranged around head mouth
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rootPivot = new T.Group();
    rootPivot.position.set(-0.74, Math.sin(angle) * 0.24, Math.cos(angle) * 0.28);

    const s0 = new T.Group();
    s0.add(new T.Mesh(armSegGeos[0], armMat));
    rootPivot.add(s0);

    const s1 = new T.Group();
    s1.position.set(-segLen[0] + 0.04, 0, 0);
    s1.add(new T.Mesh(armSegGeos[1], armMat));
    s0.add(s1);

    const s2 = new T.Group();
    s2.position.set(-segLen[1] + 0.04, 0, 0);
    s2.add(new T.Mesh(armSegGeos[2], armMat));
    s1.add(s2);

    headGrp.add(rootPivot);
    arms.push({
      root: rootPivot,
      segs: [s0, s1, s2],
      angle,
      isTentacle: false,
      phase: i * 0.78,
    });
  }

  // 2 longer feeding tentacles wrapping forward onto the Egi lure
  const tentSegLen = [0.84, 0.86, 0.72];
  const tentSegGeos = tentSegLen.map((L, idx) => {
    const r0 = 0.072 - idx * 0.012;
    const r1 = 0.062 - idx * 0.01;
    const g = new T.CylinderGeometry(r1, r0, L, 10);
    g.rotateZ(Math.PI / 2);
    g.translate(-L * 0.5, 0, 0);
    return g;
  });
  const clubGeo = new T.SphereGeometry(0.11, 10, 8);
  clubGeo.scale(1.8, 0.65, 1.0);

  [-1, 1].forEach((side, idx) => {
    const rootPivot = new T.Group();
    rootPivot.position.set(-0.76, -0.14, side * 0.22);

    const s0 = new T.Group();
    s0.add(new T.Mesh(tentSegGeos[0], armMat));
    rootPivot.add(s0);

    const s1 = new T.Group();
    s1.position.set(-tentSegLen[0] + 0.04, 0, 0);
    s1.add(new T.Mesh(tentSegGeos[1], armMat));
    s0.add(s1);

    const s2 = new T.Group();
    s2.position.set(-tentSegLen[1] + 0.04, 0, 0);
    s2.add(new T.Mesh(tentSegGeos[2], armMat));
    const club = new T.Mesh(clubGeo, tentacleClubMat);
    club.position.set(-tentSegLen[2] + 0.05, 0, 0);
    s2.add(club);
    s1.add(s2);

    headGrp.add(rootPivot);
    arms.push({
      root: rootPivot,
      segs: [s0, s1, s2],
      angle: side > 0 ? 0.12 : Math.PI - 0.12,
      side,
      isTentacle: true,
      phase: idx * Math.PI,
    });
  });

  function updateSquid(t, pullRatio, slipFactor, flashLevel) {
    // Mantle jet-pulse compression + chromatophore bioluminescent flash
    const jetWave = Math.sin(t * (3.2 + pullRatio * 5.2));
    const pulse = (0.04 + pullRatio * 0.11) * jetWave;
    mantleMesh.scale.set(1.0 + pulse * 0.55, 0.80 * (1.0 - pulse), 1.0 - pulse);
    mantleMat.emissiveIntensity = isBig
      ? 0.24 + flashLevel * 1.15 + Math.max(0, jetWave) * pullRatio * 0.42
      : 0.12 + flashLevel * 0.55 + Math.max(0, jetWave) * pullRatio * 0.22;

    // Undulating wing fins (traveling wave from mantle tip toward collar)
    const finFreq = 4.5 + pullRatio * 8.5 + slipFactor * 4.0;
    const finAmp = 0.14 + pullRatio * 0.26 + slipFactor * 0.12;
    for (let f = 0; f < fins.length; f++) {
      const fin = fins[f];
      const posAttr = fin.geo.attributes.position;
      const bd = fin.baseData;
      for (let i = 0; i < bd.length; i++) {
        const d = bd[i];
        const wave = Math.sin(d.u * 7.2 - t * finFreq + (fin.side > 0 ? 0 : 0.45));
        const lift = wave * finAmp * d.v * d.v;
        posAttr.setXYZ(i, d.x, d.y + lift, d.z);
      }
      posAttr.needsUpdate = true;
      fin.geo.computeVertexNormals();
    }

    // Subtle Egi wobble as squid pulls on the taut line
    egiPivot.rotation.z = Math.sin(t * (4.0 + pullRatio * 6.0)) * (0.05 + pullRatio * 0.08);
    egiPivot.rotation.y = Math.cos(t * (3.2 + pullRatio * 5.0)) * (0.04 + pullRatio * 0.07);

    // Articulated arms & feeding tentacles
    const armFreq = 3.6 + pullRatio * 6.5;
    for (let i = 0; i < arms.length; i++) {
      const a = arms[i];
      if (a.isTentacle) {
        // Wrap steadily around the Egi lure with slight tension flex
        const flex = Math.sin(t * armFreq + a.phase) * (0.05 + pullRatio * 0.08);
        a.segs[0].rotation.y = a.side * (0.28 + flex * 0.5);
        a.segs[0].rotation.z = -0.06 + flex * 0.4;
        a.segs[1].rotation.y = a.side * (-0.36 - flex * 0.6);
        a.segs[2].rotation.y = a.side * (-0.28 + flex * 0.5);
      } else {
        const ca = Math.cos(a.angle);
        const sa = Math.sin(a.angle);
        // Outer arms streamline back when jetting hard, flare playfully at rest
        const flare = (0.34 - pullRatio * 0.18) + Math.sin(t * armFreq + a.phase) * (0.10 + pullRatio * 0.14);
        const wave1 = Math.sin(t * armFreq - 0.9 + a.phase) * (0.12 + pullRatio * 0.18);
        const wave2 = Math.sin(t * armFreq - 1.8 + a.phase) * (0.18 + pullRatio * 0.24);
        a.segs[0].rotation.z = -sa * flare;
        a.segs[0].rotation.y = ca * flare;
        a.segs[1].rotation.z = -sa * (-flare * 0.55 + wave1);
        a.segs[1].rotation.y = ca * (-flare * 0.55 + wave1);
        a.segs[2].rotation.z = -sa * wave2;
        a.segs[2].rotation.y = ca * wave2;
      }
    }
  }

  return {
    group: rig,
    attachMarker: egi.attachMarker,
    siphonMarker,
    update: updateSquid,
  };
}

/* ----------------------------------------------------- European Sea Bass */

function buildMinnowLure() {
  const lure = new T.Group();

  // Sleek aerodynamic minnow jerkbait (~2.2 cm long, nose tow-eye at -X, tail at +X)
  const pts = [
    [-1.08, 0.04],
    [-0.92, 0.16],
    [-0.58, 0.24],
    [-0.10, 0.23],
    [0.45, 0.17],
    [0.88, 0.10],
    [1.06, 0.03],
  ];
  const geo = latheAlongX(pts, 24);
  geo.scale(1.0, 1.08, 0.58);

  const c = makeCanvas(128, 64);
  const g = c.getContext('2d');
  // Circumference UV: d = -sin(2*PI*u) -> +1 dorsal teal back, 0 chrome silver flanks, -1 orange belly
  for (let x = 0; x < 128; x++) {
    const d = -Math.sin((x / 128) * Math.PI * 2);
    let r, gr, b;
    if (d > 0.2) {
      const t = (d - 0.2) / 0.8;
      r = lerp(38, 7, t);
      gr = lerp(218, 138, t);
      b = lerp(206, 156, t);
    } else if (d > -0.35) {
      const t = (d + 0.35) / 0.55;
      r = lerp(236, 38, t * 0.35);
      gr = lerp(246, 218, t * 0.35);
      b = lerp(252, 206, t * 0.35);
    } else {
      const t = (-d - 0.35) / 0.65;
      r = lerp(236, 255, t);
      gr = lerp(246, 132, t);
      b = lerp(252, 72, t);
    }
    g.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`;
    g.fillRect(x, 0, 1, 64);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;

  const mat = new T.MeshPhysicalMaterial({
    map: tex,
    metalness: 0.72,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  lure.add(new T.Mesh(geo, mat));

  // Translucent diving lip (bib) at nose
  const lipMat = new T.MeshPhysicalMaterial({
    color: 0xdcf8ff,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.52,
    side: T.DoubleSide,
  });
  const lip = new T.Mesh(
    createExtrudedFin(
      [
        [0, 0],
        [-0.48, -0.22],
        [-0.54, -0.34],
        [-0.14, -0.14],
      ],
      0.24,
      0.01
    ),
    lipMat
  );
  lip.position.set(-0.92, -0.06, 0);
  lure.add(lip);

  // Lure eyes
  [-1, 1].forEach((side) => {
    const eye = createGlossyEye(0.085, 0xffe436, 0x0c2430);
    eye.position.set(-0.78, 0.06, side * 0.12);
    if (side < 0) eye.rotation.y = Math.PI;
    lure.add(eye);
  });

  // Micro metallic treble hooks (belly & tail)
  const hookMat = new T.MeshPhysicalMaterial({ color: 0xe6edf4, metalness: 0.96, roughness: 0.16 });
  const hookRingGeo = new T.TorusGeometry(0.10, 0.018, 6, 12, Math.PI * 1.35);
  [
    [-0.12, -0.24, 0],
    [1.06, -0.02, 0],
  ].forEach(([hx, hy, hz]) => {
    const grp = new T.Group();
    grp.position.set(hx, hy, hz);
    for (let k = 0; k < 3; k++) {
      const h = new T.Mesh(hookRingGeo, hookMat);
      h.rotation.y = (k / 3) * Math.PI * 2;
      h.rotation.z = Math.PI * 0.85;
      grp.add(h);
    }
    lure.add(grp);
  });

  // Front split-ring tow eye (-X tip)
  const towRing = new T.Mesh(new T.TorusGeometry(0.085, 0.022, 8, 18), hookMat);
  towRing.position.set(-1.14, -0.02, 0);
  lure.add(towRing);

  const attachMarker = new T.Object3D();
  attachMarker.position.set(-1.22, -0.02, 0);
  lure.add(attachMarker);

  return { group: lure, attachMarker };
}

function buildSeaBassRig() {
  const rig = new T.Group();
  const bodyTex = createSeaBassTexture();

  const bodyMat = new T.MeshPhysicalMaterial({
    map: bodyTex,
    metalness: 0.56,
    roughness: 0.24,
    clearcoat: 0.78,
    clearcoatRoughness: 0.15,
  });

  const finMat = new T.MeshPhysicalMaterial({
    color: 0x627c92,
    emissive: 0x0b1c2a,
    roughness: 0.34,
    metalness: 0.24,
    clearcoat: 0.45,
    transparent: true,
    opacity: 0.86,
    side: T.DoubleSide,
  });

  const spineMat = new T.MeshPhysicalMaterial({
    color: 0xb6cad8,
    metalness: 0.65,
    roughness: 0.28,
  });

  // --- Segment 0: Head & Forebody (snout facing +X at x = +4.4, back to x = +0.5)
  const headSeg = new T.Group();
  rig.add(headSeg);

  const forePts = [
    [0.52, 1.18],
    [1.15, 1.24],
    [1.95, 1.22],
    [2.75, 1.06],
    [3.48, 0.78],
    [4.05, 0.42],
    [4.42, 0.10],
  ];
  const foreGeo = latheAlongX(forePts, 36);
  // Flatten laterally into streamlined oval bass profile
  foreGeo.scale(1.0, 1.06, 0.54);
  const foreMesh = new T.Mesh(foreGeo, bodyMat);
  foreMesh.castShadow = true;
  headSeg.add(foreMesh);

  // Sculpted lower jaw (slightly open fighting bite)
  const jawGeo = latheAlongX(
    [
      [3.32, 0.40],
      [3.85, 0.30],
      [4.34, 0.12],
    ],
    20
  );
  jawGeo.scale(1.0, 0.55, 0.52);
  jawGeo.translate(-3.32, 0, 0);
  const jawMesh = new T.Mesh(jawGeo, bodyMat);
  jawMesh.position.set(3.36, -0.22, 0);
  jawMesh.rotation.z = -0.18;
  headSeg.add(jawMesh);

  // Subtle metallic gill covers (operculum) left & right
  const gillShape = [
    [2.32, 0.52],
    [2.78, 0.32],
    [2.86, -0.32],
    [2.36, -0.58],
    [2.16, -0.10],
  ];
  const gillGeo = createExtrudedFin(gillShape, 0.08, 0.025);
  const gillMat = new T.MeshPhysicalMaterial({
    color: 0xb4c6d4,
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 0.8,
  });
  [-1, 1].forEach((side) => {
    const gill = new T.Mesh(gillGeo, gillMat);
    gill.position.set(0, -0.02, side * 0.55);
    gill.rotation.y = side * 0.14;
    headSeg.add(gill);
  });

  // Glossy metallic Sea Bass eyes
  [-1, 1].forEach((side) => {
    const eye = createGlossyEye(0.24, 0xe8d58a, 0x425666);
    eye.position.set(3.46, 0.24, side * 0.38);
    if (side < 0) eye.rotation.y = Math.PI;
    headSeg.add(eye);
  });

  // Spiny first dorsal fin (iconic Sea Bass crest!)
  const dorsal1 = new T.Group();
  dorsal1.position.set(1.55, 1.18, 0);
  const dorsal1Mesh = new T.Mesh(
    createExtrudedFin(
      [
        [0.68, -0.10],
        [0.48, 0.72],
        [0.10, 0.92],
        [-0.35, 0.80],
        [-0.82, 0.54],
        [-1.08, -0.04],
      ],
      0.04,
      0.01
    ),
    finMat
  );
  dorsal1.add(dorsal1Mesh);
  // Crisp dorsal spines along the fin
  for (let s = 0; s < 6; s++) {
    const u = s / 5;
    const h = 0.62 + Math.sin(u * Math.PI) * 0.32;
    const sp = new T.Mesh(new T.CylinderGeometry(0.012, 0.022, h, 6), spineMat);
    sp.position.set(0.45 - u * 1.25, h * 0.44, 0);
    sp.rotation.z = 0.36 + u * 0.18;
    dorsal1.add(sp);
  }
  headSeg.add(dorsal1);

  // Paired Pectoral fins (articulated!)
  const pecGeo = createExtrudedFin(
    [
      [0, 0],
      [-0.25, 0.22],
      [-1.18, -0.12],
      [-1.05, -0.50],
      [-0.18, -0.32],
    ],
    0.035,
    0.01
  );
  const pecFins = [-1, 1].map((side) => {
    const p = new T.Group();
    p.position.set(2.22, -0.42, side * 0.54);
    const m = new T.Mesh(pecGeo, finMat);
    p.add(m);
    headSeg.add(p);
    return { pivot: p, side };
  });

  // Pelvic fins underneath
  const pelGeo = createExtrudedFin(
    [
      [0, 0],
      [-0.22, -0.58],
      [-0.82, -0.68],
      [-0.62, -0.10],
    ],
    0.03,
    0.008
  );
  [-1, 1].forEach((side) => {
    const pv = new T.Mesh(pelGeo, finMat);
    pv.position.set(1.68, -0.96, side * 0.22);
    pv.rotation.x = side * 0.32;
    headSeg.add(pv);
  });

  // Minnow lure hooked cleanly at the corner of the Sea Bass's open jaw;
  // pivots smoothly forward when pulled toward the reel or back along the cheek when charging away!
  const lurePivot = new T.Group();
  lurePivot.position.set(4.24, -0.16, -0.22);
  headSeg.add(lurePivot);
  const minnow = buildMinnowLure();
  minnow.group.position.set(1.05, 0.0, 0.0);
  minnow.group.rotation.y = Math.PI;
  lurePivot.add(minnow.group);

  // --- Segment 1: Mid-body (pivoted at x = 0.95, overlapping smoothly into headSeg)
  const midSeg = new T.Group();
  midSeg.position.set(0.95, 0, 0);
  headSeg.add(midSeg);

  const midPts = [
    [-2.45, 0.62],
    [-1.70, 0.88],
    [-0.85, 1.10],
    [-0.10, 1.21],
    [0.28, 1.18],
  ];
  const midGeo = latheAlongX(midPts, 32);
  midGeo.scale(1.0, 1.06, 0.54);
  const midMesh = new T.Mesh(midGeo, bodyMat);
  midMesh.castShadow = true;
  midSeg.add(midMesh);

  // Soft second dorsal fin
  const dorsal2 = new T.Mesh(
    createExtrudedFin(
      [
        [0.0, -0.05],
        [-0.22, 0.72],
        [-0.95, 0.62],
        [-1.36, 0.28],
        [-1.32, -0.12],
      ],
      0.04,
      0.01
    ),
    finMat
  );
  dorsal2.position.set(-0.55, 0.96, 0);
  midSeg.add(dorsal2);

  // Anal fin
  const analFin = new T.Mesh(
    createExtrudedFin(
      [
        [0.0, 0.06],
        [-0.28, -0.64],
        [-0.96, -0.54],
        [-1.24, -0.12],
        [-1.12, 0.14],
      ],
      0.04,
      0.01
    ),
    finMat
  );
  analFin.position.set(-0.78, -0.84, 0);
  midSeg.add(analFin);

  // --- Segment 2: Tail Peduncle & Forked Caudal Fin (pivoted at x = -2.15 in midSeg)
  const tailSeg = new T.Group();
  tailSeg.position.set(-2.15, 0, 0);
  midSeg.add(tailSeg);

  const pedPts = [
    [-1.45, 0.34],
    [-0.90, 0.42],
    [-0.30, 0.56],
    [0.24, 0.66],
  ];
  const pedGeo = latheAlongX(pedPts, 24);
  pedGeo.scale(1.0, 1.06, 0.50);
  const pedMesh = new T.Mesh(pedGeo, bodyMat);
  pedMesh.castShadow = true;
  tailSeg.add(pedMesh);

  // Wide sharp forked V-notch caudal tail fin
  const tailFin = new T.Mesh(
    createExtrudedFin(
      [
        [0.05, 0.28],
        [-0.92, 1.32],
        [-1.68, 1.46],
        [-1.24, 0.42],
        [-0.98, 0.0],
        [-1.24, -0.42],
        [-1.68, -1.46],
        [-0.92, -1.32],
        [0.05, -0.28],
      ],
      0.045,
      0.012
    ),
    finMat
  );
  tailFin.position.set(-1.32, 0, 0);
  tailSeg.add(tailFin);

  const gillBubbleMarker = new T.Object3D();
  gillBubbleMarker.position.set(2.2, 0.0, 0.4);
  headSeg.add(gillBubbleMarker);

  // Exterior cheek/gill clearance guide for braid routing when bass steers away from the reel
  const flankGuideMarker = new T.Object3D();
  flankGuideMarker.position.set(-0.25, 0.14, -1.45);
  rig.add(flankGuideMarker);

  function updateBass(t, pullRatio, slipFactor, yaw, flankSide) {
    // High-energy S-wave tail whip proportional to pullKgf & slip
    const swimFreq = 5.6 + pullRatio * 12.5 + slipFactor * 5.0;
    const amp = 0.14 + pullRatio * 0.30 + slipFactor * 0.12;

    // Head-shake + counter-yaw
    const headYaw = Math.sin(t * swimFreq) * (amp * 0.36);
    headSeg.rotation.y = headYaw;
    midSeg.rotation.y = Math.sin(t * swimFreq - 1.05) * (amp * 0.92);
    tailSeg.rotation.y = Math.sin(t * swimFreq - 2.15) * (amp * 1.48);

    // Subtle jaw chomp & dorsal erection during aggressive pulls
    jawMesh.rotation.z = -0.18 - pullRatio * 0.16 - Math.sin(t * (swimFreq * 0.6)) * 0.06;
    dorsal1.rotation.z = -0.10 + pullRatio * 0.18;

    // Pectoral fins flare & feather rapidly
    for (let i = 0; i < pecFins.length; i++) {
      const pf = pecFins[i];
      pf.pivot.rotation.y = pf.side * (0.48 + Math.sin(t * (swimFreq * 0.55) + pf.side) * (0.20 + pullRatio * 0.18));
      pf.pivot.rotation.z = -0.18 - Math.cos(t * (swimFreq * 0.55)) * 0.12;
    }

    // Hook minnow lure cleanly at the exterior corner of the bass's jaw
    const side = flankSide < 0 ? -1 : 1;
    const awayFactor = clamp((Math.cos(yaw) + 0.15) / 1.15, 0, 1);
    const jawZ = side * lerp(0.20, 0.28, awayFactor);
    lurePivot.position.set(4.24, -0.16, jawZ);

    // Angle lure smoothly toward the reel (-X in stage => (-cos(yaw), -sin(yaw)) in bass rig space),
    // swept cleanly back along the exterior cheek when running away so it never clips the gill cover
    const rawReelYaw = Math.atan2(Math.sin(yaw), -Math.cos(yaw));
    const maxSweep = 2.64;
    const targetLureYaw = Math.abs(rawReelYaw) > maxSweep ? -side * maxSweep : rawReelYaw;
    const lureWobble = Math.sin(t * 14.0) * (0.03 + pullRatio * 0.045);
    let desiredLureYaw = targetLureYaw - headYaw * 0.72 + lureWobble;
    if (awayFactor > 0.35) {
      if (side < 0) desiredLureYaw = clamp(desiredLureYaw, 0.4, 2.68);
      else desiredLureYaw = clamp(desiredLureYaw, -2.68, -0.4);
    } else {
      desiredLureYaw = clamp(desiredLureYaw, -2.68, 2.68);
    }
    lurePivot.rotation.y = desiredLureYaw;

    // Compute smooth exterior flank clearance waypoint outside the hooked gill/cheek (|z| >= 1.45)
    const ch = Math.cos(headYaw);
    const sh = Math.sin(headYaw);
    const pivotX = 4.24 * ch + jawZ * sh;
    const pivotZ = -4.24 * sh + jawZ * ch;
    const totalLureYaw = headYaw + desiredLureYaw;
    const estAttachX = pivotX + 2.27 * Math.cos(totalLureYaw);
    const estAttachZ = pivotZ - 2.27 * Math.sin(totalLureYaw);
    const flankX = estAttachX - Math.cos(yaw) * 2.6;
    const rawFlankZ = estAttachZ - Math.sin(yaw) * 2.6;
    const flankZ = side * Math.max(1.45, side * rawFlankZ);
    flankGuideMarker.position.set(flankX, 0.14, flankZ);
  }

  return {
    group: rig,
    attachMarker: minnow.attachMarker,
    siphonMarker: gillBubbleMarker,
    flankGuideMarker,
    update: updateBass,
  };
}

/* ------------------------------------------- 3D Topwater Popper & Tuna Rig */

function buildTopwaterPopper(scale = 1.0) {
  const grp = new T.Group();
  grp.scale.setScalar(scale);

  // Cupped popper body (sardine-chartreuse holographic foil + bright red cupped splash mouth!)
  const bodyGeo = new T.CylinderGeometry(0.42, 0.20, 2.25, 24);
  bodyGeo.rotateZ(-Math.PI / 2);
  const bodyMat = new T.MeshPhysicalMaterial({
    color: 0x3ec6e8,
    emissive: 0x0a3448,
    emissiveIntensity: 0.25,
    metalness: 0.82,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const body = new T.Mesh(bodyGeo, bodyMat);
  grp.add(body);

  // Chartreuse flash stripe along upper back
  const stripeGeo = new T.BoxGeometry(1.9, 0.14, 0.44);
  const stripeMat = new T.MeshPhysicalMaterial({
    color: 0xc8ff2e,
    emissive: 0x5d8800,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.4,
  });
  const stripe = new T.Mesh(stripeGeo, stripeMat);
  stripe.position.set(0.05, 0.27, 0);
  grp.add(stripe);

  // Bright red cupped splash face at nose (+X)
  const cupGeo = new T.CylinderGeometry(0.42, 0.34, 0.16, 24, 1, false);
  cupGeo.rotateZ(-Math.PI / 2);
  const cupMat = new T.MeshPhysicalMaterial({
    color: 0xe62b2b,
    emissive: 0x640a0a,
    emissiveIntensity: 0.35,
    roughness: 0.24,
    clearcoat: 0.9,
  });
  const cup = new T.Mesh(cupGeo, cupMat);
  cup.position.set(1.16, 0, 0);
  grp.add(cup);

  // Eyes
  const eyeGeo = new T.SphereGeometry(0.11, 14, 10);
  const eyeMat = new T.MeshPhysicalMaterial({ color: 0xffe46b, roughness: 0.1, clearcoat: 1.0 });
  [-1, 1].forEach((s) => {
    const e = new T.Mesh(eyeGeo, eyeMat);
    e.position.set(0.65, 0.12, s * 0.34);
    grp.add(e);
  });

  // Heavy-duty stainless belly & tail treble hook silhouettes
  const hookMat = new T.MeshStandardMaterial({ color: 0xd6dce2, metalness: 0.95, roughness: 0.2 });
  const ringGeo = new T.TorusGeometry(0.12, 0.028, 8, 16);
  const noseRing = new T.Mesh(ringGeo, hookMat);
  noseRing.position.set(1.30, 0, 0);
  grp.add(noseRing);

  const bellyHook = new T.Mesh(new T.TorusGeometry(0.18, 0.032, 8, 16, Math.PI * 1.4), hookMat);
  bellyHook.position.set(0.05, -0.44, 0);
  grp.add(bellyHook);

  const attachMarker = new T.Object3D();
  attachMarker.position.set(1.38, 0, 0);
  grp.add(attachMarker);

  return { group: grp, attachMarker };
}

function createTunaSkinTexture(isBluefin) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');

  // Deep metallic cobalt-indigo dorsal fading sharply to bright iridescent silver-pearl belly
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, isBluefin ? '#08152c' : '#0b1e3f');
  grad.addColorStop(0.26, isBluefin ? '#133163' : '#184480');
  grad.addColorStop(0.42, isBluefin ? '#3a6ba4' : '#d6b74b'); // subtle gold lateral line on Yellowfin!
  grad.addColorStop(0.54, '#c6d6e4');
  grad.addColorStop(0.80, '#e8f1f8');
  grad.addColorStop(1.0, '#ffffff');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // Subtle vertical pelagic silver-blue tiger bars along flanks
  for (let i = 0; i < 18; i++) {
    const x = 60 + i * 24;
    g.fillStyle = 'rgba(210, 234, 255, 0.16)';
    g.fillRect(x, h * 0.34, 6, h * 0.36);
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildTunaRig(weightKg = 80) {
  const rig = new T.Group();
  const isGiant = weightKg >= 100;
  const girth = weightKg >= 110 ? 1.84 : weightKg >= 70 ? 1.50 : 1.18;
  const lenScale = weightKg >= 110 ? 1.76 : weightKg >= 70 ? 1.46 : 1.18;

  const skinTex = createTunaSkinTexture(true);
  const bodyMat = new T.MeshPhysicalMaterial({
    map: skinTex,
    metalness: isGiant ? 0.56 : 0.50,
    roughness: 0.17,
    clearcoat: 0.94,
    clearcoatRoughness: 0.08,
    side: T.DoubleSide,
  });
  const finDarkMat = new T.MeshPhysicalMaterial({
    color: isGiant ? 0x112242 : 0x172d54,
    metalness: 0.45,
    roughness: 0.28,
    clearcoat: 0.7,
    side: T.DoubleSide,
  });
  const finGoldMat = new T.MeshPhysicalMaterial({
    color: isGiant ? 0xd9a82b : 0xe8b936,
    emissive: 0x3a2500,
    emissiveIntensity: 0.28,
    metalness: 0.32,
    roughness: 0.26,
    clearcoat: 0.72,
    side: T.DoubleSide,
  });

  // 1. Torpedo fusiform pelagic body (head toward +X, tail toward -X, matching Sea Bass convention!)
  const bodySegs = 28;
  const radSegs = 22;
  const bodyGeo = new T.SphereGeometry(1, bodySegs, radSegs);
  const pos = bodyGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -1..+1
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Streamlined tuna teardrop profile: bulky muscular chest at x ~ +0.25, razor-thin caudal peduncle at x = -1
    const taper = x < 0
      ? Math.pow(1 - Math.abs(x), 0.72)
      : Math.pow(1 - x * 0.96, 0.55);
    const rx = x * 4.55 * lenScale;
    const ry = y * 1.48 * girth * Math.max(0.11, taper);
    const rz = z * 0.96 * girth * Math.max(0.08, taper);
    pos.setXYZ(i, rx, ry, rz);
  }
  bodyGeo.computeVertexNormals();
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  rig.add(bodyMesh);

  // 2. Sculpted head & eyes + hooked Topwater Popper
  const headPivot = new T.Group();
  rig.add(headPivot);

  const eyeGeo = new T.SphereGeometry(0.24 * girth, 14, 12);
  const irisMat = new T.MeshPhysicalMaterial({ color: 0xe8c85a, metalness: 0.5, roughness: 0.12, clearcoat: 1.0 });
  const pupilMat = new T.MeshBasicMaterial({ color: 0x05070a });
  [-1, 1].forEach((side) => {
    const eye = new T.Mesh(eyeGeo, irisMat);
    eye.position.set(3.25 * lenScale, 0.28 * girth, side * 0.62 * girth);
    headPivot.add(eye);
    const pupil = new T.Mesh(new T.SphereGeometry(0.13 * girth, 10, 8), pupilMat);
    pupil.position.set(3.34 * lenScale, 0.29 * girth, side * 0.77 * girth);
    headPivot.add(pupil);
  });

  // Swept dorsal fin & bright golden-yellow second dorsal + anal scythe fins (iconic Yellowfin/Bluefin!)
  const d1Shape = new T.Shape();
  d1Shape.moveTo(0, 0);
  d1Shape.quadraticCurveTo(0.4, 1.35 * girth, -0.35, 1.55 * girth);
  d1Shape.lineTo(-1.85 * lenScale, 0.15);
  d1Shape.closePath();
  const d1 = new T.Mesh(new T.ExtrudeGeometry(d1Shape, { depth: 0.08, bevelEnabled: false }), finDarkMat);
  d1.position.set(1.25 * lenScale, 1.15 * girth, -0.04);
  rig.add(d1);

  const sickleLen = isGiant ? 1.65 : 1.50;
  const d2Shape = new T.Shape();
  d2Shape.moveTo(0, 0);
  d2Shape.quadraticCurveTo(-0.35, sickleLen * girth, -1.35, sickleLen * 1.18 * girth);
  d2Shape.quadraticCurveTo(-0.95, 0.45 * girth, -1.05, 0);
  d2Shape.closePath();
  const d2 = new T.Mesh(new T.ExtrudeGeometry(d2Shape, { depth: 0.08, bevelEnabled: false }), finGoldMat);
  d2.position.set(-0.95 * lenScale, 0.88 * girth, -0.04);
  rig.add(d2);

  const analFin = new T.Mesh(new T.ExtrudeGeometry(d2Shape, { depth: 0.08, bevelEnabled: false }), finGoldMat);
  analFin.scale.set(0.95, -0.95, 1);
  analFin.position.set(-1.05 * lenScale, -0.84 * girth, -0.04);
  rig.add(analFin);

  // Golden-yellow pelagic dorsal & ventral finlets along the tail peduncle
  const finletGeo = new T.ConeGeometry(0.16 * girth, 0.36 * girth, 6);
  for (let i = 0; i < 7; i++) {
    const fx = (-2.15 - i * 0.30) * lenScale;
    const fy = (0.76 - i * 0.075) * girth;
    const topF = new T.Mesh(finletGeo, finGoldMat);
    topF.position.set(fx, fy, 0);
    topF.rotation.z = 0.55;
    rig.add(topF);
    const botF = new T.Mesh(finletGeo, finGoldMat);
    botF.position.set(fx, -fy, 0);
    botF.rotation.z = Math.PI - 0.55;
    rig.add(botF);
  }

  // Sweeping sickle pectoral fins (authentic compact Atlantic Bluefin proportions)
  const pecLen = isGiant ? 2.45 : 2.25;
  const pecShape = new T.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(-pecLen * 0.55, -0.25, -pecLen * lenScale, -0.92 * girth);
  pecShape.quadraticCurveTo(-pecLen * 0.42, -0.78 * girth, -0.2, -0.32 * girth);
  pecShape.closePath();
  const pecGeo = new T.ExtrudeGeometry(pecShape, { depth: 0.07, bevelEnabled: false });
  const pecLeft = new T.Mesh(pecGeo, finDarkMat);
  pecLeft.position.set(1.55 * lenScale, -0.24 * girth, 0.82 * girth);
  pecLeft.rotation.y = 0.52;
  rig.add(pecLeft);

  const pecRight = new T.Mesh(pecGeo, finDarkMat);
  pecRight.position.set(1.55 * lenScale, -0.24 * girth, -0.82 * girth);
  pecRight.rotation.y = -0.52;
  rig.add(pecRight);

  // 3. Articulated high-aspect crescent forked caudal tail
  const tailPivot = new T.Group();
  tailPivot.position.set(-4.15 * lenScale, 0, 0);
  rig.add(tailPivot);

  const tailShape = new T.Shape();
  tailShape.moveTo(0.2, 0.22 * girth);
  tailShape.quadraticCurveTo(-0.55, 1.55 * girth, -1.65 * lenScale, 2.35 * girth);
  tailShape.quadraticCurveTo(-0.92, 0.72 * girth, -0.78, 0);
  tailShape.quadraticCurveTo(-0.92, -0.72 * girth, -1.65 * lenScale, -2.35 * girth);
  tailShape.quadraticCurveTo(-0.55, -1.55 * girth, 0.2, -0.22 * girth);
  tailShape.closePath();
  const tailMesh = new T.Mesh(new T.ExtrudeGeometry(tailShape, { depth: 0.09, bevelEnabled: false }), finDarkMat);
  tailMesh.position.z = -0.045;
  tailPivot.add(tailMesh);

  // 4. Hooked Topwater Popper at the tuna's jaw!
  const lurePivot = new T.Group();
  lurePivot.position.set(4.55 * lenScale, -0.08, 0);
  headPivot.add(lurePivot);
  const popper = buildTopwaterPopper(isGiant ? 1.15 : 1.0);
  popper.group.position.set(1.15, 0, 0);
  lurePivot.add(popper.group);

  const gillBubbleMarker = new T.Object3D();
  gillBubbleMarker.position.set(2.3 * lenScale, 0.1, 0);
  rig.add(gillBubbleMarker);

  const flankGuideMarker = new T.Object3D();
  flankGuideMarker.position.set(4.8 * lenScale, 0.2, 2.4 * girth);
  rig.add(flankGuideMarker);

  function updateTuna(animTime, smoothPull, smoothSlip, yaw = Math.PI, flankSide = 1) {
    const tailFreq = 11.5 + smoothPull * 14.5 + smoothSlip * 6.0;
    const tailAmp = 0.22 + smoothPull * 0.24 + smoothSlip * 0.10;
    tailPivot.rotation.y = Math.sin(animTime * tailFreq) * tailAmp;
    headPivot.rotation.y = -Math.sin(animTime * tailFreq) * 0.045;

    const pecWave = Math.sin(animTime * 4.5) * 0.08;
    pecLeft.rotation.y = 0.50 + smoothPull * 0.22 + pecWave;
    pecRight.rotation.y = -0.50 - smoothPull * 0.22 - pecWave;

    const side = flankSide >= 0 ? 1 : -1;
    const desiredLureYaw = wrapAngle(Math.PI - yaw);
    lurePivot.rotation.y = clamp(desiredLureYaw, -1.15, 1.15);

    const estAttachX = 4.55 * lenScale + 2.3 * Math.cos(lurePivot.rotation.y);
    const estAttachZ = -2.3 * Math.sin(lurePivot.rotation.y);
    const flankX = estAttachX - Math.cos(yaw) * 3.4;
    const flankZ = side * Math.max(2.1 * girth, Math.abs(estAttachZ - Math.sin(yaw) * 3.4));
    flankGuideMarker.position.set(flankX, 0.2, flankZ);
  }

  return {
    group: rig,
    attachMarker: popper.attachMarker,
    siphonMarker: gillBubbleMarker,
    flankGuideMarker,
    update: updateTuna,
  };
}

/* ----------------------------------------------------- main factory export */

export function createMarineLife(root) {
  const WATER_Y = -13.5;
  const CREATURE_SCALE = 1.55;
  const EMPTY_PARAMS = {};

  const stageGroup = new T.Group();
  stageGroup.name = 'marineLifeStage';
  stageGroup.visible = false;
  root.add(stageGroup);

  /* --- Stylized underwater environment (fixed in world space for true distance perception) --- */
  // Seamless water surface corridor at y = -13.5 spanning x ∈ [-160, 2600] (no hard left polygon edge!)
  const waterTex = createWaterSurfaceTexture();
  const waterGeo = new T.PlaneGeometry(4400, 170, 148, 14);
  waterGeo.rotateX(-Math.PI / 2);
  const waterBasePos = new Float32Array(waterGeo.attributes.position.array);
  const waterMat = new T.MeshPhysicalMaterial({
    map: waterTex,
    color: 0x26cce0,
    emissive: 0x074b5e,
    emissiveIntensity: 0.48,
    roughness: 0.09,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    transparent: true,
    opacity: 0.78,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const waterSurface = new T.Mesh(waterGeo, waterMat);
  waterSurface.position.set(2050.0, WATER_Y, 0.0);
  stageGroup.add(waterSurface);

  // World-fixed seabed caustic pools spaced along the entire fight corridor (never glued to the fish!)
  const causticTex = createCausticDiscTexture();
  const causticGeo = new T.PlaneGeometry(110, 66);
  causticGeo.rotateX(-Math.PI / 2);
  const causticMat = new T.MeshBasicMaterial({
    map: causticTex,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const causticPools = [];
  for (let cx = 120; cx <= 3900; cx += 180) {
    const disc = new T.Mesh(causticGeo, causticMat);
    disc.position.set(cx, -32.0, ((cx / 150) % 2 === 0 ? -4.0 : 4.0));
    stageGroup.add(disc);
    causticPools.push(disc);
  }

  // World-fixed underwater sunbeam shafts descending from y = -13.5 down to y = -30
  const beamTex = createLightBeamTexture();
  const beamMat = new T.MeshBasicMaterial({
    map: beamTex,
    color: 0x38e2f0,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const beams = [];
  const beamXs = [115, 195, 290, 395, 515, 650, 800, 970, 1160, 1380, 1620, 1900, 2220];
  beamXs.forEach((bx, idx) => {
    const cfg = {
      x: bx,
      y: -21.8,
      z: (idx % 2 === 0 ? -7.0 : 6.5),
      w: 7.4 + (idx % 3) * 1.1,
      h: 17.8,
      rz: -0.21 + (idx % 3) * 0.02,
      ry: (idx % 2 === 0 ? 0.20 : -0.18),
      phase: idx * 1.15,
    };
    const m = new T.Mesh(new T.PlaneGeometry(cfg.w, cfg.h), beamMat);
    m.position.set(cfg.x, cfg.y, cfg.z);
    m.rotation.set(0, cfg.ry, cfg.rz);
    stageGroup.add(m);
    beams.push({ mesh: m, cfg });
  });

  // World-fixed floating distance markers every 5–15 m along the back water edge (local +Z => world -Z behind fish)
  const buoyFloatGeo = new T.SphereGeometry(1.15, 14, 10);
  const buoyFloatMat = new T.MeshStandardMaterial({
    color: 0x1ee6c8,
    emissive: 0x0b7a6c,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.15,
  });
  const buoyStemGeo = new T.CylinderGeometry(0.14, 0.14, 18.5, 6);
  const buoyStemMat = new T.MeshBasicMaterial({
    color: 0x2de0d0,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const markerPlaneGeo = new T.PlaneGeometry(13.5, 5.9);
  const markerMetres = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150];
  const distanceBuoys = markerMetres.map((m) => {
    const mx = fightDistanceToX(m);
    const grp = new T.Group();
    grp.position.set(mx, WATER_Y, 18.0);
    const bob = new T.Mesh(buoyFloatGeo, buoyFloatMat);
    bob.position.set(0, 0.3, 0);
    grp.add(bob);
    const stem = new T.Mesh(buoyStemGeo, buoyStemMat);
    stem.position.set(0, -9.25, 0);
    grp.add(stem);
    const labelMat = new T.MeshBasicMaterial({
      map: createDistanceMarkerTexture(`${m} m`),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const label = new T.Mesh(markerPlaneGeo, labelMat);
    label.position.set(0, 5.2, 0);
    grp.add(label);
    stageGroup.add(grp);
    return { group: grp, metres: m, x: mx };
  });

  // Underwater aqua fill lights bathing the active creature at any fight distance
  const aquaTopLight = new T.PointLight(0x7aeaff, 2.3, 140, 1.2);
  aquaTopLight.position.set(fightDistanceToX(10), -9.0, -14.0); // local -Z => world +Z (camera-facing side)
  aquaTopLight.visible = false;
  stageGroup.add(aquaTopLight);

  const aquaBounceLight = new T.PointLight(0x149ec4, 1.35, 120, 1.25);
  aquaBounceLight.position.set(fightDistanceToX(10), -31.0, 6.0);
  aquaBounceLight.visible = false;
  stageGroup.add(aquaBounceLight);

  /* --- Three procedural 3D creatures (1.55x bold hero scale) ------------- */
  const creaturePivot = new T.Group();
  creaturePivot.rotation.order = 'YZX';
  creaturePivot.scale.setScalar(CREATURE_SCALE);
  creaturePivot.position.set(fightDistanceToX(10), -20.4, 0.0);
  stageGroup.add(creaturePivot);

  const rigs = {
    squid: buildSquidRig(false),
    bigsquid: buildSquidRig(true),
    bass: buildSeaBassRig(),
    tuna40: buildTunaRig(40),
    tuna80: buildTunaRig(80),
    tuna120: buildTunaRig(120),
  };

  Object.keys(rigs).forEach((k) => {
    rigs[k].group.visible = k === 'squid';
    creaturePivot.add(rigs[k].group);
  });

  // Ballistic Topwater Popper & Surface Blowup Splash Ring (for Tuna Casting phase!)
  const castPopper = buildTopwaterPopper(2.0);
  castPopper.group.visible = false;
  stageGroup.add(castPopper.group);

  const splashRingMat = new T.MeshBasicMaterial({
    color: 0xe6fbff,
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const splashRing = new T.Mesh(new T.RingGeometry(1.4, 3.6, 40), splashRingMat);
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.position.set(fightDistanceToX(55), WATER_Y + 0.18, 0);
  splashRing.visible = false;
  stageGroup.add(splashRing);

  let isCastingPopper = false;
  const castPopperPos = new T.Vector3();
  const castWaypoints = [castPopperPos];

  /* --- Instanced rising bubbles (44 spheres) ----------------------------- */
  const BUBBLE_COUNT = 44;
  const bubbleGeo = new T.SphereGeometry(1, 10, 8);
  const bubbleMat = new T.MeshPhysicalMaterial({
    color: 0xcff8ff,
    emissive: 0x1680a6,
    emissiveIntensity: 0.35,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const bubbleMesh = new T.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
  bubbleMesh.frustumCulled = false;
  bubbleMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  stageGroup.add(bubbleMesh);

  const bubbles = [];
  const dummy = new T.Object3D();
  const tmpColor = new T.Color();
  const tmpEmitPos = new T.Vector3();
  const tmpAttachPos = new T.Vector3();
  const tmpFlankPos = new T.Vector3();
  const waypoints1 = [tmpAttachPos];
  const waypoints2 = [tmpFlankPos, tmpAttachPos];

  for (let i = 0; i < BUBBLE_COUNT; i++) {
    bubbles.push({
      active: false,
      x: 109,
      y: -20,
      z: 0,
      vx: 0,
      vy: 2,
      vz: 0,
      age: 0,
      life: 2.0,
      r: 0.16,
      phase: i * 1.13,
    });
    dummy.position.set(0, -999, 0);
    dummy.scale.setScalar(0.0001);
    dummy.updateMatrix();
    bubbleMesh.setMatrixAt(i, dummy.matrix);
  }
  bubbleMesh.instanceMatrix.needsUpdate = true;

  /* --- Instanced squid ink-puff particles (32 spheres) ------------------- */
  const INK_COUNT = 32;
  const inkGeo = new T.SphereGeometry(1, 10, 8);
  const inkMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x16072c,
    emissiveIntensity: 0.45,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const inkMesh = new T.InstancedMesh(inkGeo, inkMat, INK_COUNT);
  inkMesh.frustumCulled = false;
  inkMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  stageGroup.add(inkMesh);

  const inkPuffs = [];
  for (let i = 0; i < INK_COUNT; i++) {
    inkPuffs.push({
      active: false,
      x: 109,
      y: -20,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 1.5,
      r0: 0.32,
      r1: 1.65,
      rot: i * 0.7,
    });
    dummy.position.set(0, -999, 0);
    dummy.scale.setScalar(0.0001);
    dummy.updateMatrix();
    inkMesh.setMatrixAt(i, dummy.matrix);
    inkMesh.setColorAt(i, tmpColor.setHex(0x21103d));
  }
  inkMesh.instanceMatrix.needsUpdate = true;
  if (inkMesh.instanceColor) inkMesh.instanceColor.needsUpdate = true;

  /* --- Internal simulation & animation state ----------------------------- */
  let currentSpecies = 'squid';
  let hasInitialPose = false;
  let smoothX = fightDistanceToX(10);
  let smoothY = -20.4;
  let smoothZ = 0.0;
  let smoothPull = 0.0;
  let smoothSlip = 0.0;
  let flashLevel = 0.0;
  let animTime = 0.0;

  // Dynamic Sea Bass steering state machine
  let bassYaw = Math.PI - 0.45;
  let steerSign = 1;
  let prevBassPulling = false;
  let bassSteerTimer = 0.0;
  let bassFlankSide = -1;

  // Escape burst tracking
  let wasEscaped = false;
  let escapeStartX = fightDistanceToX(10);
  let escapeStartY = -20.4;
  let escapeStartZ = 0.0;

  let bubbleNext = 0;
  let bubbleTimer = 0.0;
  let inkNext = 0;
  let inkCooldown = 0.0;
  let prng = 13379;

  function nextRand() {
    prng = (prng * 1664525 + 1013904223) >>> 0;
    return prng / 4294967296;
  }

  function localToStage(node, out) {
    out.set(0, 0, 0);
    let cur = node;
    while (cur && cur !== stageGroup) {
      cur.updateMatrix();
      out.applyMatrix4(cur.matrix);
      cur = cur.parent;
    }
    return out;
  }

  function spawnBubble(origin, intensity) {
    const b = bubbles[bubbleNext];
    bubbleNext = (bubbleNext + 1) % BUBBLE_COUNT;
    b.active = true;
    b.x = origin.x + (nextRand() - 0.5) * 1.65;
    b.y = origin.y + (nextRand() - 0.5) * 0.75;
    b.z = origin.z + (nextRand() - 0.5) * 1.35;
    b.vx = -0.9 - nextRand() * 1.8 - intensity * 1.6;
    b.vy = 2.6 + nextRand() * 2.2 + intensity * 1.5;
    b.vz = (nextRand() - 0.5) * 1.35;
    b.age = 0;
    b.life = 1.8 + nextRand() * 1.6;
    b.r = 0.13 + nextRand() * 0.24;
  }

  function spawnInkBurst(origin, isBig) {
    const count = isBig ? 6 : 4;
    for (let k = 0; k < count; k++) {
      const p = inkPuffs[inkNext];
      inkNext = (inkNext + 1) % INK_COUNT;
      p.active = true;
      p.x = origin.x + (nextRand() - 0.5) * 0.70;
      p.y = origin.y + (nextRand() - 0.5) * 0.55;
      p.z = origin.z + (nextRand() - 0.5) * 0.70;
      p.vx = -(3.6 + nextRand() * 3.8) * (isBig ? 1.2 : 1.0);
      p.vy = (nextRand() - 0.42) * 1.9;
      p.vz = (nextRand() - 0.5) * 2.4;
      p.age = 0;
      p.life = (isBig ? 1.65 : 1.30) + nextRand() * 0.65;
      p.r0 = (isBig ? 0.42 : 0.30) + nextRand() * 0.18;
      p.r1 = (isBig ? 2.15 : 1.48) + nextRand() * 0.55;
      p.rot = nextRand() * Math.PI * 2;
    }
  }

  function clearParticles() {
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      bubbles[i].active = false;
      dummy.position.set(0, -999, 0);
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix();
      bubbleMesh.setMatrixAt(i, dummy.matrix);
    }
    bubbleMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < INK_COUNT; i++) {
      inkPuffs[i].active = false;
      dummy.position.set(0, -999, 0);
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix();
      inkMesh.setMatrixAt(i, dummy.matrix);
    }
    inkMesh.instanceMatrix.needsUpdate = true;
  }

  /* --- Public API methods ------------------------------------------------ */

  function setVisible(visible) {
    const v = !!visible;
    stageGroup.visible = v;
    aquaTopLight.visible = v;
    aquaBounceLight.visible = v;
    if (!v) clearParticles();
  }

  function setSpecies(species) {
    const next = rigs[species] ? species : 'squid';
    if (next === currentSpecies) return;
    currentSpecies = next;
    Object.keys(rigs).forEach((k) => {
      rigs[k].group.visible = k === currentSpecies;
    });
    clearParticles();
    if (currentSpecies === 'bass') {
      bassYaw = Math.PI - 0.45;
      steerSign = 1;
      prevBassPulling = false;
      bassSteerTimer = 0.0;
      bassFlankSide = -1;
    }
  }

  function update(params) {
    const p = params || EMPTY_PARAMS;
    const dt = clamp(Number.isFinite(p.dt) ? p.dt : 1 / 60, 0, 0.08);
    const elapsed = Number.isFinite(p.elapsed) ? p.elapsed : animTime + dt;
    const pullKgf = Math.max(0, Number.isFinite(p.pullKgf) ? p.pullKgf : 0);
    const dragLimitKgf = Math.max(0, Number.isFinite(p.dragLimitKgf) ? p.dragLimitKgf : 1);
    const slipSpeedMs = Math.max(0, Number.isFinite(p.slipSpeedMs) ? p.slipSpeedMs : 0);
    const reeling = !!p.reeling;
    const running = !!p.running;
    const escaped = !!p.escaped;
    const escapeElapsed = Math.max(0, Number.isFinite(p.escapeElapsed) ? p.escapeElapsed : 0);

    // Monotonic true distance from reel (fish ONLY returns when user reels it in!)
    const rawDist = Number.isFinite(p.fishDistM)
      ? p.fishDistM
      : Number.isFinite(p.startDistM)
        ? p.startDistM + (Number.isFinite(p.netOutM) ? p.netOutM : 0)
        : Number.isFinite(p.netOutM)
          ? 10 + p.netOutM
          : 10;
    const dist = Math.max(FIGHT_BOATSIDE_M, rawDist);

    animTime += dt;

    if (escaped && !wasEscaped) {
      wasEscaped = true;
      escapeStartX = smoothX;
      escapeStartY = smoothY;
      escapeStartZ = smoothZ;
      localToStage(rigs[currentSpecies].siphonMarker, tmpEmitPos);
      if (!isFishSpecies(currentSpecies)) {
        spawnInkBurst(tmpEmitPos, true);
        spawnInkBurst(tmpEmitPos, true);
      } else {
        for (let bi = 0; bi < 10; bi++) spawnBubble(tmpEmitPos, 1.5);
      }
    } else if (!escaped && wasEscaped) {
      wasEscaped = false;
      creaturePivot.scale.setScalar(CREATURE_SCALE);
    }

    const peak = SPECIES_PEAK[currentSpecies] || 1.5;
    const rawPull = escaped ? 1.35 : clamp(pullKgf / peak, 0, 1.35);
    const rawSlip = escaped ? 1.45 : clamp(slipSpeedMs / 1.6, 0, 1.5);
    const dragStress = dragLimitKgf > 0.05 ? clamp(pullKgf / dragLimitKgf, 0, 1.4) : 0;

    const snap = !hasInitialPose || !!p.snap;
    const blend = snap ? 1.0 : 1 - Math.exp(-dt * 6.5);
    smoothPull = lerp(smoothPull, rawPull, blend);
    smoothSlip = lerp(smoothSlip, rawSlip, blend);

    // Excitement flash for squid chromatophores (spikes sharply on surges, decays smoothly)
    const targetFlash = clamp(rawPull * 0.85 + rawSlip * 0.55 + (dragStress > 0.9 ? 0.25 : 0), 0, 1.3);
    const flashBlend = snap ? 1.0 : 1 - Math.exp(-dt * (targetFlash > flashLevel ? 11.0 : 3.2));
    flashLevel = lerp(flashLevel, targetFlash, flashBlend);

    const isFish = isFishSpecies(currentSpecies);
    const isTuna = isTunaSpecies(currentSpecies);
    const tunaMode = isTuna ? (p.tunaMode || null) : null; // 'horizontal' | 'dive' | 'circling' | null
    const tunaDepthM = isTuna && Number.isFinite(p.tunaDepthM) ? Math.max(1.0, p.tunaDepthM) : 4.0;
    const tunaCirclePhase = isTuna && Number.isFinite(p.tunaCirclePhase) ? p.tunaCirclePhase : 0;
    const castingPopper = !!p.castingPopper;
    const castProgress = clamp(Number.isFinite(p.castProgress) ? p.castProgress : 0, 0, 1);
    const castDistM = Number.isFinite(p.castDistM) ? Math.max(10, p.castDistM) : dist;
    isCastingPopper = castingPopper;

    // --- 0. Ballistic Topwater Popper Casting & Surface Blowup Strike (Tuna Casting mode)
    if (castingPopper && p.rodTipPos) {
      const startX = p.rodTipPos.x;
      const startY = p.rodTipPos.y;
      const startZ = p.rodTipPos.z || 0;
      const landX = tunaDistanceToX(castDistM);
      const flightEnd = 0.54;
      const chugEnd = 0.82;
      castPopper.group.visible = true;
      if (castProgress < flightEnd) {
        const u = castProgress / flightEnd;
        const px = lerp(startX, landX, u);
        const arcH = Math.min(48, Math.max(24, (landX - startX) * 0.24));
        const py = lerp(startY, WATER_Y + 0.35, u) + Math.sin(Math.PI * u) * arcH;
        castPopper.group.position.set(px, py, startZ * (1 - u));
        castPopper.group.rotation.set(0, 0, Math.atan2(arcH * Math.PI * Math.cos(Math.PI * u), Math.max(1, landX - startX)));
        castPopperPos.copy(castPopper.group.position);
        splashRing.visible = false;
        // Keep tuna deep & stalking beneath the landing zone during flight
        creaturePivot.visible = false;
      } else if (castProgress < chugEnd) {
        const u = (castProgress - flightEnd) / (chugEnd - flightEnd);
        const chugX = landX - u * 16.0 + Math.sin(u * Math.PI * 6) * 1.8;
        const popY = WATER_Y + 0.35 + Math.max(0, Math.sin(u * Math.PI * 6)) * 1.4;
        castPopper.group.position.set(chugX, popY, Math.sin(u * Math.PI * 3) * 1.6);
        castPopper.group.rotation.set(0, Math.PI, 0.22);
        castPopperPos.copy(castPopper.group.position);
        // Expanding whitewater splash ring on entry & chugs
        const ringU = (u * 2.4) % 1;
        splashRing.visible = true;
        splashRing.position.set(chugX, WATER_Y + 0.22, castPopper.group.position.z);
        splashRing.scale.setScalar(1.0 + ringU * 5.2);
        splashRingMat.opacity = (1 - ringU) * 0.72;
        creaturePivot.visible = true;
        smoothX = chugX + 14 * (1 - u);
        smoothY = lerp(-34, -22, u);
        smoothZ = castPopper.group.position.z;
        creaturePivot.position.set(smoothX, smoothY, smoothZ);
        creaturePivot.rotation.set(0, Math.PI, 0.38);
        rigs[currentSpecies].update(animTime, 0.45, 0, Math.PI, 1);
      } else {
        // Giant Red Tuna erupts upward onto the topwater popper with a huge surface boil!
        const u = (castProgress - chugEnd) / (1 - chugEnd);
        const boilX = landX - 16.0;
        castPopper.group.visible = u < 0.55;
        castPopper.group.position.set(boilX, WATER_Y + 0.4 + u * 2.4, 0);
        castPopperPos.copy(castPopper.group.position);
        splashRing.visible = true;
        splashRing.position.set(boilX, WATER_Y + 0.25, 0);
        splashRing.scale.setScalar(1.8 + u * 10.5);
        splashRingMat.opacity = (1 - u * 0.65) * 0.92;
        creaturePivot.visible = true;
        smoothX = boilX;
        smoothY = lerp(-22, WATER_Y - 2.0, Math.sin(u * Math.PI * 0.75));
        smoothZ = 0;
        creaturePivot.position.set(smoothX, smoothY, smoothZ);
        creaturePivot.rotation.set(0, 0.25, -0.35 + u * 0.65);
        rigs[currentSpecies].update(animTime, 0.95, 0.6, 0.25, 1);
      }
      aquaTopLight.position.set(castPopperPos.x, WATER_Y + 4.5, -14.0);
      aquaBounceLight.position.set(castPopperPos.x, -31.0, 6.0);
      return;
    } else {
      castPopper.group.visible = false;
      splashRing.visible = false;
      creaturePivot.visible = true;
    }

    // --- 1. Pelagic Fish dynamic steering state machine
    let bassYawVel = 0.0;
    const isTunaCircling = isTuna && !escaped && tunaMode === 'circling';
    const isTunaDiving = isTuna && !escaped && running && tunaMode === 'dive';
    const isTunaCircleRush = isTuna && !escaped && running && tunaMode === 'circle-rush';
    if (isFish) {
      const isBassPulling = smoothPull >= 0.25;
      if (isBassPulling) {
        bassSteerTimer += dt;
        if (bassSteerTimer > 3.6) {
          steerSign = -steerSign;
          bassSteerTimer = 0.0;
        }
      } else if (prevBassPulling) {
        steerSign = -steerSign;
        bassSteerTimer = 0.0;
      }
      prevBassPulling = isBassPulling;

      let targetYaw;
      if (escaped) {
        targetYaw = steerSign * 0.12;
      } else if (isTunaCircling) {
        // Tangent heading along the 3D elliptical death-circle beneath the boat!
        const vx = -Math.sin(tunaCirclePhase);
        const vz = Math.cos(tunaCirclePhase);
        targetYaw = Math.atan2(-vz, vx);
      } else if (isTunaCircleRush) {
        // Short lower-intensity angled surge beneath the rod breaking out of the circle
        targetYaw = steerSign * 0.58;
      } else if (isTunaDiving) {
        // Diving steeply downward & slightly away/broadside
        targetYaw = steerSign * 0.36;
      } else if (isBassPulling) {
        const awayAngle = 0.25 + (1 - clamp(smoothPull, 0, 1)) * 0.85;
        targetYaw = steerSign * awayAngle;
      } else {
        const restOffset = reeling ? 0.34 : 0.45;
        targetYaw = steerSign > 0 ? Math.PI - restOffset : -Math.PI + restOffset;
      }

      let yawDiff = wrapAngle(targetYaw - bassYaw);
      if (!isTunaCircling) {
        if (!isBassPulling && bassYaw * targetYaw < 0 && Math.cos(bassYaw) > -0.15) {
          yawDiff = targetYaw + (bassYaw >= 0 ? Math.PI * 2 : -Math.PI * 2) - bassYaw;
        } else if (isBassPulling && bassYaw * targetYaw < 0 && Math.cos(bassYaw) < -0.2) {
          const viaPi = targetYaw + (bassYaw >= 0 ? Math.PI * 2 : -Math.PI * 2) - bassYaw;
          if (Math.abs(viaPi) < Math.PI * 1.35) yawDiff = viaPi;
        }
      }

      const yawRate = isTunaCircling ? 8.5 : isBassPulling ? 4.8 : reeling ? 5.2 : 4.2;
      const yawBlend = snap ? 1.0 : 1 - Math.exp(-dt * yawRate);
      const yawStep = yawDiff * yawBlend;
      bassYaw = wrapAngle(bassYaw + yawStep);
      bassYawVel = dt > 1e-4 ? yawStep / dt : 0.0;

      const sinYaw = Math.sin(bassYaw);
      if (Math.abs(sinYaw) > 0.02) {
        bassFlankSide = sinYaw > 0 ? -1 : 1;
      } else {
        bassFlankSide = -steerSign;
      }
    }

    // --- 2. Creature position & fight choreography in root local space
    let targetX = isTuna ? tunaDistanceToX(dist) : fightDistanceToX(dist);

    const activeEnergy = running ? Math.max(0.22, smoothPull) : smoothPull * 0.8;
    const nearSurface = clamp((6 - dist) / 5.5, 0, 1);
    const surfaceLiftY = nearSurface * 3.4;

    let targetY;
    let targetZ;

    if (isTuna) {
      const depthVisual = clamp(tunaDepthM * 1.08, 3.0, 64.0);
      if (isTunaCircling) {
        // Exhausted Red Tuna death-circles directly beneath the boat/rod, spiraling up as you pump!
        const boatCenterX = clamp(56.0 + dist * 0.85, 54.0, 96.0);
        const radiusX = clamp(16.0 + dist * 0.42, 16.0, 32.0);
        const radiusZ = clamp(18.0 + dist * 0.52, 18.0, 38.0);
        targetX = boatCenterX + Math.cos(tunaCirclePhase) * radiusX;
        targetZ = Math.sin(tunaCirclePhase) * radiusZ;
        targetY = clamp(WATER_Y - 4.0 - depthVisual, -76.0, -16.5);
      } else if (isTunaCircleRush) {
        // Lower-intensity desperation burst right under the rod/boat before returning to circles
        const boatCenterX = clamp(66.0 + dist * 0.95, 62.0, 112.0);
        targetX = boatCenterX + 12.0;
        targetZ = Math.sin(tunaCirclePhase) * 20.0 + steerSign * 10.0;
        targetY = clamp(WATER_Y - 5.5 - Math.min(54.0, depthVisual + 5.0), -74.0, -21.0);
      } else if (isTunaDiving) {
        // Vertical Sounding Dive: pulls horizontally closer while plunging steeply straight downward!
        targetX = Math.max(82.0, tunaDistanceToX(dist * 0.62));
        targetZ = Math.sin(elapsed * 2.1) * 5.5 - Math.sin(bassYaw) * 6.0;
        targetY = clamp(WATER_Y - 6.0 - depthVisual, -78.0, -24.0);
      } else {
        // Screaming Horizontal Run or Rest/Pump window
        const runFreq = 1.65 + smoothPull * 1.9;
        const steerDriftZ = -Math.sin(bassYaw) * (2.2 + smoothPull * 7.2 + smoothSlip * 2.4);
        const weaveZ = Math.sin(elapsed * runFreq) * (0.8 + activeEnergy * 2.4);
        targetZ = clamp(steerDriftZ + weaveZ, -20.0, 20.0);
        targetY = clamp(
          WATER_Y - 5.0 - Math.min(depthVisual, running ? 14.0 : depthVisual) + surfaceLiftY + Math.sin(elapsed * 2.2) * 1.1,
          -72.0,
          -17.0
        );
      }
    } else if (isFish) {
      const runFreq = 1.45 + smoothPull * 1.9;
      const steerDriftZ = -Math.sin(bassYaw) * (1.2 + smoothPull * 4.8 + smoothSlip * 2.6);
      const weaveZ = Math.sin(elapsed * runFreq) * (0.65 + activeEnergy * 1.55);
      targetZ = clamp(steerDriftZ + weaveZ, -12.0, 12.0);
      targetY =
        -20.4 +
        surfaceLiftY +
        Math.sin(elapsed * (runFreq * 0.72) + 0.9) * (0.45 + activeEnergy * 1.15) -
        smoothPull * 3.0 -
        smoothSlip * 1.2;
      targetY = clamp(targetY, -26.0, -17.0);
    } else {
      // Squid & Big Squid jet-propulsion pulses diving deeper during heavy bursts
      const jetFreq = currentSpecies === 'bigsquid' ? 1.30 : 1.70;
      targetZ = clamp(Math.sin(elapsed * jetFreq + 0.4) * (0.65 + activeEnergy * 2.4), -9.0, 9.0);
      targetY =
        -20.0 +
        surfaceLiftY +
        Math.sin(elapsed * 2.0) * (0.42 + activeEnergy * 0.75) -
        smoothPull * 3.4 -
        smoothSlip * 1.3;
      targetY = clamp(targetY, -26.0, -16.5);
    }

    const xBlend = snap ? 1.0 : 1 - Math.exp(-dt * (isTunaCircling ? 7.0 : 10.0));
    const posBlend = snap ? 1.0 : 1 - Math.exp(-dt * (isTunaDiving ? 4.2 : 5.2));
    if (escaped) {
      // Dramatic 3D escape bolt: creature rockets rightward & dives deeper into the open ocean!
      const speedA = isTuna ? 58.0 : isFish ? 46.0 : 38.0;
      const speedB = isTuna ? 46.0 : isFish ? 42.0 : 32.0;
      const diveA = isTuna ? 6.4 : isFish ? 3.8 : 4.4;
      smoothX = escapeStartX + speedA * escapeElapsed + speedB * escapeElapsed * escapeElapsed;
      smoothY = escapeStartY - diveA * escapeElapsed - 1.3 * escapeElapsed * escapeElapsed;
      smoothZ = escapeStartZ + steerSign * Math.min(11.0, escapeElapsed * 6.5);
      const shrink = escapeElapsed > 2.0 ? clamp(1 - (escapeElapsed - 2.0) * 0.45, 0.25, 1) : 1;
      creaturePivot.scale.setScalar(CREATURE_SCALE * shrink);
    } else {
      smoothX = lerp(smoothX, targetX, xBlend);
      smoothY = lerp(smoothY, targetY, posBlend);
      smoothZ = lerp(smoothZ, targetZ, posBlend);
      creaturePivot.scale.setScalar(CREATURE_SCALE);
    }

    creaturePivot.position.set(smoothX, smoothY, smoothZ);

    // Creature attitude (yaw / pitch / roll using YZX order for clean full-360 yaw + body pitch/roll)
    if (isFish) {
      const headShake = Math.sin(elapsed * (11.0 + smoothPull * 16.0)) * (0.035 + smoothPull * 0.11);
      creaturePivot.rotation.y = bassYaw + (isTunaCircling ? headShake * 0.35 : headShake);
      if (escaped) {
        creaturePivot.rotation.z = -0.32;
        creaturePivot.rotation.x = 0;
      } else if (isTunaDiving) {
        // Dramatic nose-down sounding dive pitch (-54 deg)!
        creaturePivot.rotation.z = lerp(creaturePivot.rotation.z, -0.94, snap ? 1 : 1 - Math.exp(-dt * 4.5));
        creaturePivot.rotation.x = clamp(Math.sin(elapsed * 4.2) * 0.18, -0.35, 0.35);
      } else if (isTunaCircleRush) {
        // Gentler nose-down desperation dive pitch (-26 deg) under the rod!
        creaturePivot.rotation.z = lerp(creaturePivot.rotation.z, -0.46, snap ? 1 : 1 - Math.exp(-dt * 4.5));
        creaturePivot.rotation.x = lerp(creaturePivot.rotation.x, steerSign * 0.24, snap ? 1 : 1 - Math.exp(-dt * 4.0));
      } else if (isTunaCircling) {
        // Banked inward roll as the exhausted bluefin spirals slowly upward below the boat!
        const risePitch = reeling ? 0.22 : 0.08;
        creaturePivot.rotation.z = lerp(creaturePivot.rotation.z, risePitch, snap ? 1 : 1 - Math.exp(-dt * 4.0));
        creaturePivot.rotation.x = lerp(creaturePivot.rotation.x, 0.44, snap ? 1 : 1 - Math.exp(-dt * 4.0));
      } else {
        creaturePivot.rotation.z = clamp((targetY - smoothY) * 0.10 - smoothPull * 0.14, -0.45, 0.32);
        creaturePivot.rotation.x = clamp(bassYawVel * 0.16 + Math.sin(elapsed * 2.2) * 0.08, -0.42, 0.42);
      }
    } else {
      // Squid jets mantle-first toward +X, pitching down slightly on heavy jets and banking into weaves
      const dzVel = targetZ - smoothZ;
      const dyVel = targetY - smoothY;
      creaturePivot.rotation.y = escaped ? steerSign * 0.18 : clamp(-dzVel * 0.16, -0.42, 0.42);
      creaturePivot.rotation.z = escaped ? -0.26 : clamp(dyVel * 0.16 - smoothPull * 0.16, -0.40, 0.28);
      creaturePivot.rotation.x = clamp(dzVel * 0.22 + Math.sin(elapsed * 2.4) * 0.08, -0.45, 0.45);
    }

    // --- 3. Update active creature articulation
    const activeRig = rigs[currentSpecies];
    if (isFish) {
      activeRig.update(animTime, isTunaCircling ? Math.max(0.32, smoothPull) : smoothPull, smoothSlip, bassYaw, bassFlankSide);
    } else {
      activeRig.update(animTime, smoothPull, smoothSlip, flashLevel);
    }

    // Keep underwater fill lights following the creature horizontally AND vertically during deep tuna dives!
    aquaTopLight.position.x = lerp(aquaTopLight.position.x, smoothX, xBlend);
    aquaTopLight.position.y = lerp(aquaTopLight.position.y, smoothY + 13.0, posBlend);
    aquaBounceLight.position.x = lerp(aquaBounceLight.position.x, smoothX, xBlend);
    aquaBounceLight.position.y = lerp(aquaBounceLight.position.y, smoothY - 12.0, posBlend);

    // --- 4. Undulating water surface & swaying world-anchored light shafts / buoys
    const wPos = waterGeo.attributes.position;
    const waveBoost = 1.0 + smoothPull * 0.55 + smoothSlip * 0.35;
    for (let i = 0; i < wPos.count; i++) {
      const i3 = i * 3;
      const bx = waterBasePos[i3];
      const bz = waterBasePos[i3 + 2];
      const h =
        (Math.sin(bx * 0.08 - elapsed * 2.0 + bz * 0.09) * 0.38 +
          Math.cos(bz * 0.14 + elapsed * 1.65 - bx * 0.05) * 0.26) *
        waveBoost;
      wPos.setY(i, h);
    }
    wPos.needsUpdate = true;

    causticMat.opacity = 0.54 + Math.sin(elapsed * 1.8) * 0.08 + smoothPull * 0.08;
    for (let i = 0; i < causticPools.length; i++) {
      causticPools[i].rotation.y = Math.sin(elapsed * 0.32 + i * 0.9) * 0.06;
    }

    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      b.mesh.rotation.z = b.cfg.rz + Math.sin(elapsed * 0.85 + b.cfg.phase) * 0.05;
    }
    for (let i = 0; i < distanceBuoys.length; i++) {
      const db = distanceBuoys[i];
      db.group.position.y = WATER_Y + Math.sin(elapsed * 1.9 + i * 0.8) * 0.28;
    }

    // --- 5. Rising bubbles from surging creature (popping cleanly at WATER_Y = -13.5)
    localToStage(activeRig.siphonMarker, tmpEmitPos);
    const bubbleRate = 5.0 + smoothPull * 16.0 + smoothSlip * 14.0;
    bubbleTimer += dt * bubbleRate;
    while (bubbleTimer >= 1.0) {
      bubbleTimer -= 1.0;
      spawnBubble(tmpEmitPos, smoothPull + smoothSlip * 0.6);
    }

    const bubblePopY = WATER_Y - 0.12;
    const bubbleFadeY = WATER_Y - 1.15;
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = bubbles[i];
      if (!b.active) continue;
      b.age += dt;
      if (b.age >= b.life || b.y >= bubblePopY) {
        b.active = false;
        dummy.position.set(0, -999, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        bubbleMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      b.vx *= Math.exp(-dt * 2.2);
      b.vz *= Math.exp(-dt * 1.9);
      b.x += b.vx * dt + Math.sin(elapsed * 4.8 + b.phase) * 0.28 * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt + Math.cos(elapsed * 4.1 + b.phase) * 0.28 * dt;

      const u = b.age / b.life;
      const popFade = b.y > bubbleFadeY ? clamp((bubblePopY - b.y) / (bubblePopY - bubbleFadeY), 0, 1) : 1.0;
      const sc = b.r * Math.min(1, u * 5.0) * (1 - u * 0.22) * popFade;
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(Math.max(0.001, sc));
      dummy.updateMatrix();
      bubbleMesh.setMatrixAt(i, dummy.matrix);
    }
    bubbleMesh.instanceMatrix.needsUpdate = true;

    // --- 6. Squid ink-puff bursts on high-pull drag slip & dramatic escape ink cloud (capped below WATER_Y = -13.5)
    inkCooldown = Math.max(0, inkCooldown - dt);
    if (!isFish && (slipSpeedMs > 0.35 || (escaped && escapeElapsed < 0.85)) && inkCooldown <= 0) {
      const isBig = currentSpecies === 'bigsquid';
      spawnInkBurst(tmpEmitPos, isBig || escaped);
      inkCooldown = escaped ? 0.14 : (isBig ? 0.19 : 0.27);
    }

    let inkDirty = false;
    const inkMaxY = WATER_Y - 0.45;
    for (let i = 0; i < INK_COUNT; i++) {
      const pf = inkPuffs[i];
      if (!pf.active) continue;
      inkDirty = true;
      pf.age += dt;
      if (pf.age >= pf.life) {
        pf.active = false;
        dummy.position.set(0, -999, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        inkMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const drag = Math.exp(-dt * 2.5);
      pf.vx *= drag;
      pf.vy = pf.vy * drag + 0.28 * dt;
      pf.vz *= drag;
      pf.x += pf.vx * dt;
      pf.y = Math.min(inkMaxY, pf.y + pf.vy * dt);
      pf.z += pf.vz * dt;

      const u = pf.age / pf.life;
      const grow = lerp(pf.r0, pf.r1, 1 - Math.pow(1 - u, 2.2));
      const fade = u < 0.65 ? 1.0 : clamp((1.0 - u) / 0.35, 0, 1);
      const sc = Math.max(0.001, grow * fade);
      dummy.position.set(pf.x, pf.y, pf.z);
      dummy.rotation.set(pf.rot + u * 0.8, pf.rot * 0.7, 0);
      dummy.scale.set(sc * 1.15, sc * 0.88, sc * 1.05);
      dummy.updateMatrix();
      inkMesh.setMatrixAt(i, dummy.matrix);

      // Shift tint from dense deep indigo-violet to smoky twilight purple
      tmpColor.setRGB(
        lerp(0.11, 0.24, u),
        lerp(0.05, 0.13, u),
        lerp(0.24, 0.38, u)
      );
      inkMesh.setColorAt(i, tmpColor);
    }
    if (inkDirty) {
      inkMesh.instanceMatrix.needsUpdate = true;
      if (inkMesh.instanceColor) inkMesh.instanceColor.needsUpdate = true;
    }

    hasInitialPose = true;
  }

  function getAttachPoint(outVec3) {
    const out = outVec3 || new T.Vector3();
    if (isCastingPopper) return out.copy(castPopperPos);
    return localToStage(rigs[currentSpecies].attachMarker, out);
  }

  function getLineWaypoints() {
    if (isCastingPopper) return castWaypoints;
    const rig = rigs[currentSpecies];
    localToStage(rig.attachMarker, tmpAttachPos);
    if (isFishSpecies(currentSpecies) && Math.cos(bassYaw) > -0.15) {
      localToStage(rig.flankGuideMarker, tmpFlankPos);
      return waypoints2;
    }
    return waypoints1;
  }

  function getCreaturePosition(outVec3) {
    const out = outVec3 || new T.Vector3();
    if (isCastingPopper) return out.copy(castPopperPos);
    return out.copy(creaturePivot.position);
  }

  function getCameraFraming(mode, rodTipPos) {
    // Convert creature local coordinates to world space (root.scale.z = -1)
    const cx = isCastingPopper ? Math.max(smoothX, castPopperPos.x) : smoothX;
    const cy = isCastingPopper ? WATER_Y - 4.0 : smoothY;
    const worldCz = -smoothZ;

    if (mode === 'fish') {
      // Close-up on the active Squid / Big Squid / Sea Bass / Tuna & lure
      localToStage(rigs[currentSpecies].attachMarker, tmpAttachPos);
      const focusX =
        isFishSpecies(currentSpecies)
          ? lerp(tmpAttachPos.x, cx, 0.65)
          : lerp(tmpAttachPos.x, cx + (currentSpecies === 'bigsquid' ? 2.4 : 1.6), 0.58);
      const focusY = lerp(tmpAttachPos.y, cy, 0.65);
      const focusWorldZ = -lerp(tmpAttachPos.z, smoothZ, 0.65);
      const isTuna = isTunaSpecies(currentSpecies);
      const span = isTuna
        ? (currentSpecies === 'tuna120' ? 23.0 : currentSpecies === 'tuna80' ? 19.5 : 16.0)
        : currentSpecies === 'bigsquid' ? 12.8 : currentSpecies === 'bass' ? 10.6 : 9.0;
      const r = isTuna
        ? (currentSpecies === 'tuna120' ? 62 : currentSpecies === 'tuna80' ? 52 : 44)
        : currentSpecies === 'bigsquid' ? 36 : currentSpecies === 'bass' ? 31 : 26;
      return {
        target: [focusX, focusY, focusWorldZ],
        span,
        r,
        theta: 0.38,
        phi: 1.38,
      };
    }

    if (mode === 'rod') {
      // Dramatic 3/4 view highlighting the reel + entire flexing/pitched carbon blank & guides
      const tipX = rodTipPos && Number.isFinite(rodTipPos.x) ? rodTipPos.x : 78;
      const tipY = rodTipPos && Number.isFinite(rodTipPos.y) ? rodTipPos.y : 8.95;
      const rodTargetX = clamp((tipX - 8.0) * 0.48, 12.0, 42.0);
      const rodTargetY = clamp((tipY + 8.95) * 0.42 - 2.0, -5.0, 44.0);
      const elevBoost = Math.max(0, tipY - 18.0);
      return {
        target: [rodTargetX, rodTargetY, 0],
        span: clamp(46 + elevBoost * 0.42, 46, 68),
        r: clamp(105 + elevBoost * 0.92, 105, 152),
        theta: 0.28,
        phi: 1.42,
      };
    }

    // 'fight': dramatic close-in view framing reel + full bending rod + creature!
    const isTunaFight = isTunaSpecies(currentSpecies);
    const leftX = -20.0;
    const aheadRunway = isTunaFight ? Math.max(36.0, (cx - leftX) * 0.16) : Math.max(76.0, (cx - leftX) * 0.26);
    const rightX = isTunaFight ? Math.max(145.0, cx + aheadRunway) : Math.max(180.0, cx + aheadRunway);
    const midX = (leftX + rightX) * 0.5;
    const halfX = (rightX - leftX) * 0.5;

    const tipY = rodTipPos && Number.isFinite(rodTipPos.y) ? rodTipPos.y : 8.95;
    const topY = Math.max(14.0, tipY + 6.0);
    const botY = Math.min(cy - (isTunaFight ? 14.0 : 6.0), tipY - 4.0);
    const midY = (topY + botY) * 0.5;
    const vertSpan = (topY - botY) * (isTunaFight ? 0.68 : 0.72);

    return {
      target: [midX, midY, worldCz * 0.28],
      span: Math.max(halfX * (isTunaFight ? 0.84 : 0.90), vertSpan),
      r: isTunaFight
        ? clamp(Math.max(halfX * 2.45, vertSpan * 2.65), 165, 480)
        : clamp(Math.max(halfX * 2.95, vertSpan * 3.1), 190, 4400),
      theta: isTunaFight ? 0.26 : 0.18,
      phi: isTunaFight ? 1.34 : 1.39,
    };
  }

  // Run one initial zero-dt pose pass so attach point & waypoints are valid immediately
  update({
    dt: 0,
    elapsed: 0,
    pullKgf: 0,
    dragLimitKgf: 1,
    slipSpeedMs: 0,
    fishDistM: 10,
    startDistM: 10,
    reeling: false,
    running: false,
  });

  return {
    group: stageGroup,
    setVisible,
    setSpecies,
    update,
    getAttachPoint,
    getLineWaypoints,
    getCreaturePosition,
    getCameraFraming,
  };
}
