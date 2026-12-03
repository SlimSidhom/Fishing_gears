import * as T from '../../vendor/three.module.min.js';

// Procedural studio-grade CanvasTexture generators for the 2025 Daiwa Emeraldas Air PC LT2500-H.
// Zero external image downloads: all metal grain, EVA pores, spool graphics, MQ plate markings,
// Daiwa D-Vec medallions, and rotor decals are synthesized deterministically in memory.

const cache = {};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Fast deterministic PRNG (Mulberry32) so textures look identical across sessions.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Draws the crisp geometric Daiwa D-Vec emblem centered at (cx, cy) with height h.
function drawDVec(ctx, cx, cy, h, fillStyle) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = h / 100;
  ctx.scale(s, s);
  ctx.fillStyle = fillStyle;

  // Stylized italic vector "D" + twin speed chevrons (Daiwa D-Vec silhouette)
  // Top-left bar & upper sweeping stroke
  ctx.beginPath();
  ctx.moveTo(-66, -42);
  ctx.lineTo(24, -42);
  ctx.quadraticCurveTo(64, -42, 68, -6);
  ctx.quadraticCurveTo(70, 26, 36, 40);
  ctx.lineTo(-10, 40);
  ctx.lineTo(4, 21);
  ctx.lineTo(28, 21);
  ctx.quadraticCurveTo(46, 17, 46, -2);
  ctx.quadraticCurveTo(46, -22, 20, -22);
  ctx.lineTo(-76, -22);
  ctx.closePath();
  ctx.fill();

  // Inner angled chevron / speed blade
  ctx.beginPath();
  ctx.moveTo(-44, -10);
  ctx.lineTo(14, -10);
  ctx.lineTo(24, 0);
  ctx.lineTo(-4, 40);
  ctx.lineTo(-30, 40);
  ctx.lineTo(-4, 4);
  ctx.lineTo(-54, 4);
  ctx.closePath();
  ctx.fill();

  // Trailing left accent dash
  ctx.beginPath();
  ctx.moveTo(-74, 16);
  ctx.lineTo(-34, 16);
  ctx.lineTo(-44, 32);
  ctx.lineTo(-84, 32);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// 1. Fine metallic gunmetal micro-flake bump map for Zaion MQ body & AIRDRIVE rotor
export function makeMetalFlakeBump() {
  if (cache.flake) return cache.flake;
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const rng = mulberry32(202501);

  for (let i = 0; i < size * size; i++) {
    // Base neutral grey with fine metallic micro-flake sparkle distribution
    const r1 = rng();
    const r2 = rng();
    let v = 124 + (r1 - 0.5) * 30;
    if (r2 > 0.92) v += 58 * (r2 - 0.92) / 0.08; // bright micro-flakes
    else if (r2 < 0.08) v -= 34 * (0.08 - r2) / 0.08;
    v = Math.max(0, Math.min(255, Math.round(v)));
    const p = i * 4;
    d[p] = v;
    d[p + 1] = v;
    d[p + 2] = v;
    d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.anisotropy = 4;
  cache.flake = tex;
  return tex;
}

// 2. Fine directional brushed satin aluminum bump/roughness map
export function makeBrushedMetalTex() {
  if (cache.brushed) return cache.brushed;
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = mulberry32(202502);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 2400; i++) {
    const y = rng() * h;
    const x = rng() * w;
    const len = 40 + rng() * 220;
    const v = Math.round(104 + rng() * 48);
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.16 + rng() * 0.24})`;
    ctx.lineWidth = 0.6 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
    // Wrap around horizontally for seamless tiling
    if (x + len > w) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(x + len - w, y);
      ctx.stroke();
    }
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  cache.brushed = tex;
  return tex;
}

// 3. Matte micro-porous black EVA foam bump texture for the Power Round EVA knob
export function makeEvaFoamTex() {
  if (cache.eva) return cache.eva;
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = mulberry32(202503);

  // Soft uneven cell base
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const v = Math.round(126 + (rng() - 0.5) * 44);
    const p = i * 4;
    d[p] = v;
    d[p + 1] = v;
    d[p + 2] = v;
    d[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // Add fine micro-pores (dark dimples) & subtle foam grains (light speckles) wrapped seamlessly
  for (let i = 0; i < 1800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.6 + rng() * 1.5;
    const dark = rng() < 0.65;
    ctx.fillStyle = dark
      ? `rgba(38,38,38,${0.32 + rng() * 0.35})`
      : `rgba(195,195,195,${0.22 + rng() * 0.25})`;
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        const px = x + ox;
        const py = y + oy;
        if (px < -r || px > size + r || py < -r || py > size + r) continue;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(7, 5);
  tex.anisotropy = 4;
  cache.eva = tex;
  return tex;
}

// Helper: draws a 45-degree sculpted teardrop / spearhead cutout port with anodized
// emerald-teal chamfered walls and a deep recessed dark interior (matching step_8 & step_47).
function drawTeardropPort(ctx, cx, cy, len, width, angleRad) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  const halfL = len * 0.5;
  const halfW = width * 0.5;

  function traceSpear(scaleX, scaleY, shiftX, shiftY) {
    const lx = halfL * scaleX;
    const wy = halfW * scaleY;
    ctx.beginPath();
    ctx.moveTo(-lx + shiftX, shiftY);
    ctx.bezierCurveTo(
      -lx * 0.45 + shiftX, -wy * 1.15 + shiftY,
      lx * 0.35 + shiftX, -wy * 1.05 + shiftY,
      lx + shiftX, shiftY
    );
    ctx.bezierCurveTo(
      lx * 0.35 + shiftX, wy * 1.05 + shiftY,
      -lx * 0.45 + shiftX, wy * 1.15 + shiftY,
      -lx + shiftX, shiftY
    );
    ctx.closePath();
  }

  // Outer machined silver highlight rim
  traceSpear(1.06, 1.14, 0, 0);
  ctx.fillStyle = '#eef3f7';
  ctx.fill();

  // Anodized emerald-teal chamfered wall
  const tealGrad = ctx.createLinearGradient(-halfL, -halfW, halfL, halfW);
  tealGrad.addColorStop(0, '#00cbb8');
  tealGrad.addColorStop(0.45, '#00a496');
  tealGrad.addColorStop(1, '#006860');
  traceSpear(1.0, 1.0, 0, 0);
  ctx.fillStyle = tealGrad;
  ctx.fill();

  // Sharp specular gleam along upper chamfer
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(130, 255, 244, 0.72)';
  ctx.lineWidth = Math.max(2, width * 0.08);
  traceSpear(0.95, 0.92, -2, -width * 0.12);
  ctx.stroke();
  ctx.restore();

  // Deep recessed cutout void
  const holeGrad = ctx.createLinearGradient(0, -halfW * 0.6, 0, halfW * 0.6);
  holeGrad.addColorStop(0, '#040608');
  holeGrad.addColorStop(0.65, '#0b1015');
  holeGrad.addColorStop(1, '#1a242b');
  traceSpear(0.70, 0.62, halfL * 0.04, halfW * 0.04);
  ctx.fillStyle = holeGrad;
  ctx.fill();

  // Subtle metallic rim shadow on far interior edge
  ctx.strokeStyle = 'rgba(0, 210, 192, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

// Helper: draws a sharp-tipped diagonal anodized emerald-teal slash groove (matching step_8 & step_39).
function drawDiagonalSlash(ctx, x0, y0, x1, y1, thickness) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5);
  ctx.rotate(ang);

  const hl = len * 0.5;
  const hw = thickness * 0.5;

  // Crisp light-silver chamfer edge
  ctx.beginPath();
  ctx.moveTo(-hl - 3, 0);
  ctx.quadraticCurveTo(0, -hw - 3, hl + 3, 0);
  ctx.quadraticCurveTo(0, hw + 3, -hl - 3, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(244, 248, 252, 0.88)';
  ctx.fill();

  // Vibrant emerald-teal anodized groove
  const g = ctx.createLinearGradient(-hl, -hw, hl, hw);
  g.addColorStop(0, '#008c80');
  g.addColorStop(0.35, '#00c4b3');
  g.addColorStop(0.7, '#00a496');
  g.addColorStop(1, '#00756b');
  ctx.beginPath();
  ctx.moveTo(-hl, 0);
  ctx.quadraticCurveTo(0, -hw, hl, 0);
  ctx.quadraticCurveTo(0, hw, -hl, 0);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();

  // Deep central V-cut shadow hairline
  ctx.beginPath();
  ctx.moveTo(-hl * 0.88, 0);
  ctx.lineTo(hl * 0.88, 0);
  ctx.strokeStyle = 'rgba(0, 42, 38, 0.72)';
  ctx.lineWidth = Math.max(1.8, thickness * 0.16);
  ctx.stroke();

  ctx.restore();
}

// 4. High-res 2048x512 spool skirt graphic texture
// Mapping convention (with flipped U on cylX):
//   v = 1 (canvas y = 0)   -> front of spool skirt (near ribbed line arbor, x ≈ 3.60)
//   v = 0 (canvas y = 512) -> rear edge of spool skirt (near rotor, x ≈ 1.74)
//   u = 0.00 -> world -Z (handle / MQ plate side, home view & step_39)
//   u = 0.25 -> world +Y (top of spool, visible in step_8 & step_39)
//   u = 0.50 -> world +Z (right / cap side, visible in step_8)
//   u = 0.75 -> world -Y (bottom of spool)
export function makeSpoolSkirtTex() {
  if (cache.spoolSkirt) return cache.spoolSkirt;
  const W = 2048;
  const H = 512;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rng = mulberry32(202504);

  // Base brushed satin silver aluminum gradient
  const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0.0, '#c8cfd6');
  baseGrad.addColorStop(0.08, '#e3e8ed');
  baseGrad.addColorStop(0.35, '#d5dbe1');
  baseGrad.addColorStop(0.70, '#dfe4e9');
  baseGrad.addColorStop(0.92, '#c7ced6');
  baseGrad.addColorStop(1.0, '#aeb6bf');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Fine circumferential lathe-brushed lines
  for (let i = 0; i < 900; i++) {
    const y = rng() * H;
    const v = Math.round(188 + rng() * 58);
    ctx.strokeStyle = `rgba(${v},${v + 2},${v + 5},${0.08 + rng() * 0.14})`;
    ctx.lineWidth = 0.7 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Thin crisp circumferential anodized emerald-teal top accent groove (under line arbor)
  ctx.fillStyle = '#0e1418';
  ctx.fillRect(0, 12, W, 5);
  const topTeal = ctx.createLinearGradient(0, 16, 0, 29);
  topTeal.addColorStop(0, '#00ccb8');
  topTeal.addColorStop(0.5, '#00a496');
  topTeal.addColorStop(1, '#007368');
  ctx.fillStyle = topTeal;
  ctx.fillRect(0, 16, W, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(0, 28, W, 2);

  // Rear emerald-teal anodized accent rim band near rotor edge
  ctx.fillStyle = 'rgba(18,22,26,0.65)';
  ctx.fillRect(0, H - 34, W, 5);
  const botTeal = ctx.createLinearGradient(0, H - 29, 0, H - 6);
  botTeal.addColorStop(0, '#00c4b2');
  botTeal.addColorStop(0.55, '#00a496');
  botTeal.addColorStop(1, '#006e64');
  ctx.fillStyle = botTeal;
  ctx.fillRect(0, H - 29, W, 23);

  // Subtle machined step line across upper skirt
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 134, W, 2);
  ctx.fillStyle = 'rgba(40,48,56,0.16)';
  ctx.fillRect(0, 136, W, 2);

  // Sculpted diagonal slash grooves & teardrop cutout port clusters around the circumference.
  // Cluster layout mirrors step_8.png, step_39.png, and step_47.png:
  //   - u ≈ 0.00..0.18 (handle/MQ side, visible in step_39): twin long diagonal emerald-teal slashes + lower ports
  //   - u ≈ 0.25 (top +Y): crisp Daiwa D-Vec emblem + flanking upper accent slashes
  //   - u ≈ 0.40..0.60 (right/cap side, visible in step_8): sculpted teardrop cutout ports + sweeping diagonal slashes
  //   - u ≈ 0.68..0.95 (lower/front-right, visible in step_47): line stopper recess, spec text, paired teardrop ports, "Emeraldas" script

  // Helper to wrap x across [0, W)
  function drawWrapped(fn) {
    fn(0);
    fn(-W);
    fn(W);
  }

  // 1) Paired 45-degree teardrop cutout ports (3 primary pairs around lower-mid skirt)
  const portAngles = [0.06, 0.44, 0.78];
  portAngles.forEach((uCenter) => {
    const cx = uCenter * W;
    drawWrapped((ox) => {
      // Lower wider teardrop port
      drawTeardropPort(ctx, cx + ox, 376, 205, 58, -0.58);
      // Upper sleeker spearhead port slightly offset forward
      drawTeardropPort(ctx, cx + ox + 115, 294, 178, 42, -0.58);
      // Secondary companion sharp-tipped diagonal teal slash sweeping forward-up
      drawDiagonalSlash(ctx, cx + ox + 170, 210, cx + ox + 300, 108, 17);
      drawDiagonalSlash(ctx, cx + ox + 215, 345, cx + ox + 325, 250, 15);
    });
  });

  // 2) Twin parallel sharp-tipped diagonal emerald-teal slashes prominent on the handle-side face (step_39)
  drawWrapped((ox) => {
    drawDiagonalSlash(ctx, 0.94 * W + ox, 330, 1.04 * W + ox, 185, 20);
    drawDiagonalSlash(ctx, 0.99 * W + ox, 390, 1.08 * W + ox, 255, 17);
  });

  // 3) Top-of-spool Daiwa D-Vec emblem (u ≈ 0.25, clearly visible in step_8 & step_39)
  drawWrapped((ox) => {
    const tx = 0.255 * W + ox;
    drawDVec(ctx, tx + 2, 180 + 2, 92, 'rgba(30, 38, 44, 0.35)');
    drawDVec(ctx, tx, 180, 92, '#f5f8fb');
  });

  // 4) Recessed Perfect Line Stopper pocket backdrop at u ≈ 0.655 (aligned with 3D clip in emeraldas-air.js)
  drawWrapped((ox) => {
    const px = 0.655 * W + ox;
    const py = 96;
    const rx = px - 68;
    const ry = py - 34;
    const rw = 136;
    const rh = 68;
    const rr = 16;
    ctx.save();
    ctx.fillStyle = '#181c20';
    ctx.beginPath();
    ctx.moveTo(rx + rr, ry);
    ctx.lineTo(rx + rw - rr, ry);
    ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rr);
    ctx.lineTo(rx + rw, ry + rh - rr);
    ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rr, ry + rh);
    ctx.lineTo(rx + rr, ry + rh);
    ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rr);
    ctx.lineTo(rx, ry + rr);
    ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#eef2f6';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  });

  // 5) Crisp technical model markings near the line stopper (matching step_47)
  drawWrapped((ox) => {
    ctx.save();
    ctx.textBaseline = 'middle';

    // Model code left of line stopper
    const lx = 0.555 * W + ox;
    ctx.fillStyle = '#262d34';
    ctx.font = '700 32px "Segoe UI", Arial, sans-serif';
    ctx.fillText('AIR PC LT2500-H', lx, 102);

    ctx.fillStyle = '#38424b';
    ctx.font = '600 21px "Segoe UI", Arial, sans-serif';
    ctx.fillText('PE 0.8-200m  0.6-290m  1.0-190m', lx, 136);

    // Laser-etched spool serial code to the right of the line stopper
    ctx.fillStyle = '#343d46';
    ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText('3 579592', 0.706 * W + ox, 104);

    ctx.restore();
  });

  // 6) Signature emerald-teal "Emeraldas" script wordmark (u ≈ 0.26 lower + u ≈ 0.87 mid-upper)
  function drawEmeraldasWordmark(x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.font = `italic 700 ${size}px Georgia, "Times New Roman", serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    // Subtle engraved shadow
    ctx.fillStyle = 'rgba(8, 22, 20, 0.35)';
    ctx.fillText('Emeraldas', 2, 2);

    // Metallic emerald-teal gradient fill
    const g = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
    g.addColorStop(0, '#00d9c4');
    g.addColorStop(0.5, '#00a496');
    g.addColorStop(1, '#006f66');
    ctx.fillStyle = g;
    ctx.fillText('Emeraldas', 0, 0);

    // Crisp micro-lettering underneath
    ctx.font = `700 ${Math.round(size * 0.34)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = '#252c33';
    ctx.fillText('AIR PC LT2500-H', 0, size * 0.62);
    ctx.restore();
  }

  drawWrapped((ox) => {
    drawEmeraldasWordmark(0.255 * W + ox, 340, 56);
    drawEmeraldasWordmark(0.875 * W + ox, 178, 52);
  });

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  cache.spoolSkirt = tex;
  return tex;
}

// Helper: draws text curved cleanly along a circular arc
function drawArcText(ctx, text, cx, cy, radius, startAngle, letterSpacingRad, flipBottom) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = text.split('');
  const totalSpan = (chars.length - 1) * letterSpacingRad;
  let ang = startAngle - totalSpan * 0.5;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius);
    ctx.rotate(ang + (flipBottom ? -Math.PI * 0.5 : Math.PI * 0.5));
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    ang += letterSpacingRad;
  }
  ctx.restore();
}

// 5. High-res 1024x1024 concentric brushed silver MQ Monocoque side-plate texture
// Crisp circular dark printed markings: "MQ MONOCOQUE BODY", "LIGHT & TOUGH", "HI SPEED 5.7:1"
export function makeMqPlateTex() {
  if (cache.mqPlate) return cache.mqPlate;
  const size = 1024;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rng = mulberry32(202505);

  // Subtle anisotropic brushed radial sheen (like CNC-turned aluminum engine plate)
  const radGrad = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.5);
  radGrad.addColorStop(0.0, '#c8cfd6');
  radGrad.addColorStop(0.45, '#e2e7ec');
  radGrad.addColorStop(0.76, '#d3d9e0');
  radGrad.addColorStop(0.92, '#c5ccd4');
  radGrad.addColorStop(1.0, '#aeb6bf');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, size, size);

  // Soft conical studio reflection wedges (anisotropic machined shimmer)
  for (let k = 0; k < 2; k++) {
    const a0 = k * Math.PI + 0.55;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a0);
    const wg = ctx.createLinearGradient(-size * 0.5, 0, size * 0.5, 0);
    wg.addColorStop(0, 'rgba(255,255,255,0)');
    wg.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    wg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, size * 0.52, -0.45, 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Concentric fine lathe-turned micro-grooves
  for (let i = 0; i < 420; i++) {
    const r = 110 + rng() * 395;
    const v = Math.round(170 + rng() * 80);
    ctx.strokeStyle = `rgba(${v},${v + 2},${v + 4},${0.08 + rng() * 0.14})`;
    ctx.lineWidth = 0.8 + rng() * 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp machined step rings
  [280, 392, 466].forEach((r, idx) => {
    ctx.strokeStyle = idx === 1 ? 'rgba(38,44,50,0.28)' : 'rgba(255,255,255,0.42)';
    ctx.lineWidth = idx === 1 ? 2.5 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Circular technical print markings matching step_39.png
  // Canvas angle convention: -PI/2 is TOP (+Y), 0 is RIGHT (-X rear), PI is LEFT (+X front)
  ctx.fillStyle = '#20262c';
  ctx.font = '700 33px "Segoe UI", Arial, sans-serif';
  const textR = 342;

  // Top arc: MQ MONOCOQUE BODY
  drawArcText(ctx, 'MQ  MONOCOQUE  BODY', cx, cy, textR, -Math.PI * 0.5, 0.084, false);

  // Front-lower arc (left side in home view, clearly visible in step_39): LIGHT & TOUGH
  ctx.font = '700 31px "Segoe UI", Arial, sans-serif';
  drawArcText(ctx, 'LIGHT  &  TOUGH', cx, cy, textR, Math.PI * 0.82, -0.084, true);

  // Rear-lower arc (right side in home view): HI SPEED 5.7:1
  drawArcText(ctx, 'HI  SPEED  5.7:1', cx, cy, textR, Math.PI * 0.18, -0.084, true);

  // Small crisp separator dots between arcs
  [-0.08, Math.PI + 0.08, Math.PI * 0.5].forEach((a) => {
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * textR, cy + Math.sin(a) * textR, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#009e90';
    ctx.fill();
  });

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.mqPlate = tex;
  return tex;
}

// 6. Crisp 512x512 dark brushed gunmetal drag knob center medallion with silver Daiwa D-Vec emblem
export function makeDragMedallionTex() {
  if (cache.dragMedallion) return cache.dragMedallion;
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rng = mulberry32(202506);

  // Dark brushed gunmetal base
  const bg = ctx.createRadialGradient(cx - 30, cy - 30, 12, cx, cy, size * 0.5);
  bg.addColorStop(0.0, '#323840');
  bg.addColorStop(0.55, '#1d2126');
  bg.addColorStop(0.88, '#13161a');
  bg.addColorStop(1.0, '#0a0c0e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric micro-turn lines
  for (let i = 0; i < 160; i++) {
    const r = 16 + rng() * 224;
    ctx.strokeStyle = `rgba(255,255,255,${0.02 + rng() * 0.045})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Polished outer silver bezel ring
  const rim = ctx.createLinearGradient(0, 0, size, size);
  rim.addColorStop(0, '#ffffff');
  rim.addColorStop(0.45, '#cfd6dd');
  rim.addColorStop(0.75, '#7c858f');
  rim.addColorStop(1, '#eef2f6');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.455, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dark shadow groove inside bezel
  ctx.strokeStyle = '#07090b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  // Raised chrome/silver Daiwa D-Vec emblem in center (matching step_10 & step_39)
  drawDVec(ctx, cx + 4, cy + 5, 195, 'rgba(0, 0, 0, 0.72)');
  const logoGrad = ctx.createLinearGradient(cx - 120, cy - 90, cx + 120, cy + 90);
  logoGrad.addColorStop(0, '#ffffff');
  logoGrad.addColorStop(0.5, '#e2e8ee');
  logoGrad.addColorStop(1, '#b8c1ca');
  drawDVec(ctx, cx, cy, 195, logoGrad);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.dragMedallion = tex;
  return tex;
}

// 7. Transparent decal texture with crisp silver-white "AIRDRIVE" lettering for rotor arm cheeks
export function makeRotorDecalTex() {
  if (cache.rotorDecal) return cache.rotorDecal;
  const w = 512;
  const h = 128;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // Crisp wide-tracked geometric "AIRDRIVE" lettering (matching step_8.png)
  const text = 'AIRDRIVE';
  ctx.font = '700 52px "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const spacing = 54;
  const startX = w * 0.5 - ((text.length - 1) * spacing) * 0.5;
  const cy = h * 0.52;

  ctx.fillStyle = '#f2f6fa';
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], startX + i * spacing, cy);
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.rotorDecal = tex;
  return tex;
}

/* =========================================================================
 * Procedural studio textures for the 2026 Shimano Stella SW 20000PG (SW-D)
 * ========================================================================= */

// 8. Stella SW 14000XG Tall 19 mm Spool Skirt: Deep Piano Black + Dramatic Sweeping 24K Gold Lancet Blades + STELLA / 14000
export function makeStellaSpoolSkirtTex() {
  if (cache.stellaSpoolSkirt) return cache.stellaSpoolSkirt;
  const w = 2048;
  const h = 768;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = mulberry32(202620);

  // Deep piano-black anodized aluminum base with subtle radial sheen
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#14171e');
  grad.addColorStop(0.18, '#0b0d12');
  grad.addColorStop(0.55, '#07090d');
  grad.addColorStop(0.86, '#0d1016');
  grad.addColorStop(1.0, '#161a22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle circumferential lathe sheen lines
  for (let i = 0; i < 84; i++) {
    const y = (i / 84) * h;
    ctx.strokeStyle = `rgba(255,255,255,${0.008 + rng() * 0.012})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Twin bright 24K anodized champagne-gold horizontal trim borders (top & bottom of gloss black skirt)
  const goldGrad = ctx.createLinearGradient(0, 0, w, 0);
  goldGrad.addColorStop(0.0, '#c09032');
  goldGrad.addColorStop(0.22, '#f6de94');
  goldGrad.addColorStop(0.45, '#be8c2e');
  goldGrad.addColorStop(0.72, '#fae49e');
  goldGrad.addColorStop(1.0, '#c09032');

  ctx.fillStyle = goldGrad;
  ctx.fillRect(0, 0, w, 34);
  ctx.fillRect(0, h - 36, w, 36);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, 34, w, 5);
  ctx.fillRect(0, h - 41, w, 5);

  // Helper: draws one signature sweeping diagonal 24K gold lancet/blade cutout (matching Photos 1, 3, 4, 5)
  function drawStellaBlade(cx, cy, len, width, angleRad) {
    const drawAt = (ox) => {
      ctx.save();
      ctx.translate(cx + ox, cy);
      ctx.rotate(angleRad);
      const hl = len * 0.5;
      const hw = width * 0.5;

      function traceBlade(sx, sy, dx, dy) {
        const lx = hl * sx;
        const wy = hw * sy;
        ctx.beginPath();
        ctx.moveTo(-lx + dx, dy + wy * 0.12);
        ctx.bezierCurveTo(
          -lx * 0.42 + dx, -wy * 1.15 + dy,
          lx * 0.34 + dx, -wy * 0.92 + dy,
          lx + dx, dy - wy * 0.08
        );
        ctx.bezierCurveTo(
          lx * 0.38 + dx, wy * 1.08 + dy,
          -lx * 0.38 + dx, wy * 0.96 + dy,
          -lx + dx, dy + wy * 0.12
        );
        ctx.closePath();
      }

      // 2-facet CNC machined champagne-gold chamfer bevel
      const bevelGrad = ctx.createLinearGradient(-hl, -hw, hl, hw);
      bevelGrad.addColorStop(0.0, '#9e6f1e');
      bevelGrad.addColorStop(0.25, '#fae49e');
      bevelGrad.addColorStop(0.55, '#d6a43e');
      bevelGrad.addColorStop(0.82, '#f8e096');
      bevelGrad.addColorStop(1.0, '#8f6318');
      traceBlade(1.0, 1.0, 0, 0);
      ctx.fillStyle = bevelGrad;
      ctx.fill();

      // Bright top-edge specular highlight gleam
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 248, 214, 0.80)';
      ctx.lineWidth = Math.max(3, width * 0.075);
      traceBlade(0.95, 0.90, -4, -hw * 0.20);
      ctx.stroke();
      ctx.restore();

      // Narrow recessed obsidian-black milled slit inside the golden bevel
      const slitGrad = ctx.createLinearGradient(0, -hw * 0.45, 0, hw * 0.45);
      slitGrad.addColorStop(0.0, '#020305');
      slitGrad.addColorStop(0.65, '#12161f');
      slitGrad.addColorStop(1.0, '#3a2d16');
      traceBlade(0.76, 0.36, 4, 2);
      ctx.fillStyle = slitGrad;
      ctx.fill();
      ctx.restore();
    };
    drawAt(0);
    if (cx - len < 0) drawAt(w);
    if (cx + len > w) drawAt(-w);
  }

  // Dramatic tall sweeping diagonal staggered 24K gold blade clusters (matching Photo 1 & Photo 5!)
  const bladeSpecs = [
    // Cluster A around u = 0.0 (wraps cleanly across seam)
    { cx: w * 0.00, cy: h * 0.45, len: 520, width: 108, ang: 0.62 },
    { cx: w * 0.10, cy: h * 0.69, len: 410, width: 88,  ang: 0.62 },
    { cx: w * 0.90, cy: h * 0.28, len: 410, width: 88,  ang: 0.62 },
    // Cluster B around u = 0.50 (Hero handle side!)
    { cx: w * 0.50, cy: h * 0.45, len: 520, width: 108, ang: 0.62 },
    { cx: w * 0.60, cy: h * 0.69, len: 410, width: 88,  ang: 0.62 },
    { cx: w * 0.40, cy: h * 0.28, len: 410, width: 88,  ang: 0.62 },
  ];
  bladeSpecs.forEach((b) => drawStellaBlade(b.cx, b.cy, b.len, b.width, b.ang));

  // Panel 1 (u = 0.25): Refined wide-tracked serif "STELLA" wordmark in silver-white (Photo 5)
  (function drawStellaSerif() {
    const px = w * 0.25;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#edf2f7';
    ctx.font = '400 72px Georgia, "Times New Roman", serif';
    const word = 'STELLA';
    const spacing = 16;
    const widths = Array.from(word, (ch) => ctx.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + spacing * (word.length - 1);
    let cursor = px - totalW * 0.5;
    for (let i = 0; i < word.length; i++) {
      ctx.fillText(word[i], cursor + widths[i] * 0.5, h * 0.36);
      cursor += widths[i] + spacing;
    }
    ctx.fillStyle = '#c8d1dc';
    ctx.font = '600 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SW  ·  S-ARB', px, h * 0.60);
    ctx.restore();
  })();

  // Panel 2 (u = 0.75): Crisp "14000" + authentic capacity table + "SHIMANO" (Photos 2 & 4)
  (function draw14000Panel() {
    const px = w * 0.75;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#eef3f8';
    ctx.font = '300 94px "Segoe UI", Helvetica, Arial, sans-serif';
    ctx.fillText('14000', px, h * 0.27);

    ctx.fillStyle = '#c9d2dd';
    ctx.font = '600 23px "Segoe UI", Arial, sans-serif';
    ctx.fillText('LINE CAP. (≈)  NYLON MONO (No.-m) 10-195', px, h * 0.49);
    ctx.fillText('PE (No.-m)  5-400 · 6-300 · 8-200', px, h * 0.58);
    ctx.fillText('USA / PowerPro (lb-yds)  50-400 · 65-315', px, h * 0.67);

    ctx.fillStyle = '#e5ebf2';
    ctx.font = '800 32px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SHIMANO', px, h * 0.81);
    ctx.restore();
  })();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.anisotropy = 8;
  cache.stellaSpoolSkirt = tex;
  return tex;
}

// 9. Tall 16 mm Stepped Lower Spool Skirt Collar with Trapezoidal HeatSink Windows & "X PROTECT" (Photos 2, 4, 5)
export function makeStellaLowerSkirtTex() {
  if (cache.stellaLowerSkirt) return cache.stellaLowerSkirt;
  const w = 2048;
  const h = 384;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Gloss obsidian-black upper shoulder stepping into dark gunmetal satin lower skirt
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#090b10');
  bg.addColorStop(0.24, '#131720');
  bg.addColorStop(0.68, '#1b202b');
  bg.addColorStop(1.0, '#0d1016');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal metallic sheen along upper shoulder
  ctx.fillStyle = 'rgba(220, 230, 244, 0.16)';
  ctx.fillRect(0, 10, w, 6);

  // 4 Tall Trapezoidal brushed-silver cutout windows exposing the brushed HeatSink Drag (#19645) plate
  [0.0, 0.25, 0.50, 0.75].forEach((u) => {
    const cx = u * w;
    const drawWindow = (ox) => {
      const x = cx + ox;
      ctx.save();
      const topW = 286;
      const botW = 204;
      const y0 = 54;
      const y1 = 326;

      // Outer chamfered brushed-silver titanium bezel
      const bezelGrad = ctx.createLinearGradient(x - topW * 0.5, y0, x + topW * 0.5, y1);
      bezelGrad.addColorStop(0.0, '#e3e9ef');
      bezelGrad.addColorStop(0.35, '#96a0ac');
      bezelGrad.addColorStop(0.7, '#d8e0e8');
      bezelGrad.addColorStop(1.0, '#78818d');
      ctx.beginPath();
      ctx.moveTo(x - topW * 0.5, y0);
      ctx.lineTo(x + topW * 0.5, y0);
      ctx.lineTo(x + botW * 0.5, y1);
      ctx.lineTo(x - botW * 0.5, y1);
      ctx.closePath();
      ctx.fillStyle = bezelGrad;
      ctx.fill();

      // Dark upper recessed overhang shadow bar (matching Photo 4!)
      ctx.beginPath();
      ctx.moveTo(x - topW * 0.44, y0 + 18);
      ctx.lineTo(x + topW * 0.44, y0 + 18);
      ctx.lineTo(x + topW * 0.39, y0 + 82);
      ctx.lineTo(x - topW * 0.39, y0 + 82);
      ctx.closePath();
      ctx.fillStyle = '#07090e';
      ctx.fill();

      // Tall recessed satin brushed-silver HeatSink aluminum plate visible inside lower window
      const hsGrad = ctx.createLinearGradient(x - botW * 0.5, y0 + 82, x + botW * 0.5, y1 - 18);
      hsGrad.addColorStop(0.0, '#a3acb8');
      hsGrad.addColorStop(0.35, '#d6dde6');
      hsGrad.addColorStop(0.65, '#97a1ac');
      hsGrad.addColorStop(1.0, '#c6ced8');
      ctx.beginPath();
      ctx.moveTo(x - topW * 0.39, y0 + 82);
      ctx.lineTo(x + topW * 0.39, y0 + 82);
      ctx.lineTo(x + botW * 0.43, y1 - 18);
      ctx.lineTo(x - botW * 0.43, y1 - 18);
      ctx.closePath();
      ctx.fillStyle = hsGrad;
      ctx.fill();

      // Vertical heat-dissipation micro-fluting lines across the HeatSink plate
      ctx.strokeStyle = 'rgba(20, 26, 36, 0.26)';
      ctx.lineWidth = 2.5;
      for (let k = -3; k <= 3; k++) {
        ctx.beginPath();
        ctx.moveTo(x + k * 27, y0 + 88);
        ctx.lineTo(x + k * 23, y1 - 24);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawWindow(0);
    if (cx < 300) drawWindow(w);
    if (cx > w - 300) drawWindow(-w);
  });

  // Signature "X PROTECT" metallic silver emblem on the gloss-black pillars between windows (Photo 5)
  [0.125, 0.375, 0.625, 0.875].forEach((u) => {
    const cx = u * w;
    ctx.save();
    ctx.strokeStyle = '#e8eff6';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 34, 108);
    ctx.lineTo(cx + 34, 178);
    ctx.moveTo(cx + 34, 108);
    ctx.lineTo(cx - 34, 178);
    ctx.stroke();

    ctx.fillStyle = '#e1e9f2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 24px "Segoe UI", Arial, sans-serif';
    ctx.fillText('PROTECT', cx, 224);
    ctx.restore();
  });

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.anisotropy = 8;
  cache.stellaLowerSkirt = tex;
  return tex;
}

// 10. Stella SW 14000XG Clean Radial-Brushed Dark Drag Center Cap (Authentic SW-C — no yellow text)
export function makeStellaDragMedallionTex() {
  if (cache.stellaDragMedallion) return cache.stellaDragMedallion;
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const bg = ctx.createRadialGradient(cx - 32, cy - 32, 16, cx, cy, size * 0.5);
  bg.addColorStop(0.0, '#2a303a');
  bg.addColorStop(0.55, '#14181f');
  bg.addColorStop(1.0, '#07090d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Fine concentric CNC lathe micro-rings
  for (let r = 24; r < 224; r += 8) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp subtle champagne-gold outer chamfer hairline
  ctx.strokeStyle = '#d8b158';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.stellaDragMedallion = tex;
  return tex;
}

// Legacy exports kept for any backward-compatible callers
export function makeStellaBodyPlateTex() {
  return makeStellaDragMedallionTex();
}
export function makeStellaRotorDecalTex() {
  return makeStellaLowerSkirtTex();
}
