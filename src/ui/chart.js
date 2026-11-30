import { dragLimit } from '../physics/reel-physics.js';

// Soundings drawn like a nautical chart: two shoals with depth contours every 5 m and a compass rose.
export function drawDepthChart(svg) {
  let out = '';
  function shoal(cx, cy, levels, base, step, seed, labelAngle) {
    for (let k = 0; k < levels; k++) {
      const R = base + k * step;
      let d = '';
      for (let a = 0; a <= 180; a++) {
        const th = (a / 180) * Math.PI * 2;
        const r = R * (1 + 0.09 * Math.sin(3 * th + seed + k * 0.35) + 0.05 * Math.sin(5 * th + seed * 2.1) + 0.025 * Math.sin(8 * th + k));
        d += (a ? 'L' : 'M') + (cx + r * Math.cos(th)).toFixed(1) + ' ' + (cy + r * Math.sin(th) * 0.72).toFixed(1);
      }
      out += `<path class="${k % 2 ? 'major' : ''}" d="${d}Z"/>`;
      if (k % 2) {
        const th0 = labelAngle;
        const r0 = R * (1 + 0.09 * Math.sin(3 * th0 + seed + k * 0.35) + 0.05 * Math.sin(5 * th0 + seed * 2.1) + 0.025 * Math.sin(8 * th0 + k));
        out += `<text x="${(cx + r0 * Math.cos(th0) + 6).toFixed(0)}" y="${(cy + r0 * Math.sin(th0) * 0.72 - 6).toFixed(0)}">${(k + 1) * 5} m</text>`;
      }
    }
  }
  shoal(1380, 930, 9, 90, 92, 0.7, 3.55);
  shoal(980, 10, 5, 60, 72, 2.3, 1.1);

  const x = 150;
  const y = 820;
  const rose =
    `<g class="rose">` +
    `<path d="M${x - 70} ${y}H${x + 70}M${x} ${y - 70}V${y + 70}"/>` +
    `<path d="M${x} ${y - 62}L${x + 9} ${y}L${x} ${y + 62}L${x - 9} ${y}Z"/>` +
    `<path d="M${x} ${y}m-44 0a44 44 0 1 0 88 0a44 44 0 1 0 -88 0"/>` +
    `<text x="${x - 6}" y="${y - 78}">N</text></g>`;
  svg.innerHTML = out + rose;
}

export const DRAG_CHART_LEFT = 30;
export const DRAG_CHART_RIGHT = 62;

function niceMax(v) {
  const s = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15];
  for (let i = 0; i < s.length; i++) if (s[i] >= v) return s[i];
  return Math.ceil(v);
}

export function drawDragChart({ canvas, tip, drag, fish, fullRadius, currentRadius, i18n }) {
  if (!canvas) return;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const css = getComputedStyle(document.documentElement);
  const col = (n) => css.getPropertyValue(n).trim();
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);

  const hist = drag.hist;
  const T0 = Math.max(fish.end, drag.t);
  const limit = dragLimit(drag.kg, fullRadius, currentRadius, false);
  let high = Math.max(fish.peak * 1.1 + 0.15, hist.length ? 0 : limit, drag.peak);
  hist.forEach((p) => { high = Math.max(high, p.limit); });
  const ymax = niceMax(Math.max(1, high * 1.05));

  const L = DRAG_CHART_LEFT;
  const R = DRAG_CHART_RIGHT;
  const Tp = 16;
  const B = 18;
  const X = (t) => L + (t / T0) * (w - L - R);
  const Y = (v) => Tp + (1 - Math.min(v, ymax) / ymax) * (h - Tp - B);

  c.font = '500 10px ' + col('--font-mono');
  c.textBaseline = 'middle';
  c.strokeStyle = col('--viz-grid');
  c.lineWidth = 1;
  c.fillStyle = col('--muted');
  [0, ymax / 2, ymax].forEach((v) => {
    const y = Math.round(Y(v)) + 0.5;
    c.beginPath(); c.moveTo(L, y); c.lineTo(w - R, y); c.stroke();
    c.textAlign = 'right';
    c.fillText(v % 1 ? v.toFixed(1) : String(v), L - 5, y);
  });
  c.textAlign = 'left';
  c.fillText('kgf', 2, 6);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  [0, T0 / 2, T0].forEach((t) => { c.fillText(Number(t.toFixed(1)) + ' s', X(t), h - 4); });

  c.fillStyle = col('--viz-slip');
  c.globalAlpha = 0.16;
  c.beginPath();
  for (let i = 1; i < hist.length; i++) {
    const a = hist[i - 1];
    const b = hist[i];
    if (b.slipping) c.rect(X(a.t), Tp, X(b.t) - X(a.t), h - Tp - B);
  }
  c.fill();
  c.globalAlpha = 1;

  const end = hist[hist.length - 1];
  const yD = Y(end ? end.limit : limit);
  c.strokeStyle = col('--viz-drag');
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  if (end) {
    c.moveTo(X(hist[0].t), Y(hist[0].limit));
    for (let j = 1; j < hist.length; j++) {
      const sample = hist[j];
      c.lineTo(X(sample.t), Y(hist[j - 1].limit));
      c.lineTo(X(sample.t), Y(sample.limit));
    }
  } else {
    c.moveTo(L, yD);
    c.lineTo(w - R, yD);
  }
  c.stroke();

  c.fillStyle = col('--ink');
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = '500 11px ' + col('--font-mono');
  c.fillText((end ? end.limit : limit).toFixed(1) + ' kgf', w - R + 8, yD);

  if (hist.length > 1) {
    c.strokeStyle = col('--viz-pull');
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.beginPath();
    hist.forEach((p, k) => { if (k) c.lineTo(X(p.t), Y(p.pull)); else c.moveTo(X(p.t), Y(p.pull)); });
    c.stroke();
    c.fillStyle = col('--surface-solid');
    c.beginPath(); c.arc(X(end.t), Y(end.pull), 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = col('--viz-pull');
    c.beginPath(); c.arc(X(end.t), Y(end.pull), 4, 0, Math.PI * 2); c.fill();
  } else {
    c.fillStyle = col('--muted');
    c.textAlign = 'center';
    c.font = '500 12px ' + col('--font-body');
    const ph = h - Tp - B;
    const statusText = i18n ? i18n.dragStatusLabel(drag.status) : drag.status;
    const promptText = i18n ? i18n.t('chartPrompt') : 'Press Fish pulls to start';
    c.fillText(drag.run ? statusText : promptText, (L + w - R) / 2, Tp + ph * (yD < Tp + ph / 2 ? 0.74 : 0.3));
  }

  if (drag.hoverT !== null && hist.length) {
    let best = hist[0];
    hist.forEach((p) => { if (Math.abs(p.t - drag.hoverT) < Math.abs(best.t - drag.hoverT)) best = p; });
    const hx = Math.round(X(best.t)) + 0.5;
    c.strokeStyle = col('--muted');
    c.globalAlpha = 0.6;
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(hx, Tp); c.lineTo(hx, h - B); c.stroke();
    c.globalAlpha = 1;

    if (tip) {
      tip.hidden = false;
      tip.textContent = '';
      const bv = document.createElement('b');
      bv.textContent = best.pull.toFixed(1) + ' kgf';
      tip.appendChild(bv);
      const statusStr = i18n ? i18n.dragStatusLabel(best.status) : best.status;
      const dirStr = i18n ? i18n.t(best.net < 0 ? 'dirIn' : 'dirOut') : (best.net < 0 ? 'in' : 'out');
      tip.appendChild(document.createTextNode(
        i18n ? ' ' + i18n.t('chartTipPull', { t: best.t.toFixed(1) }) : ' pull at ' + best.t.toFixed(1) + ' s'
      ));
      tip.appendChild(document.createElement('br'));
      tip.appendChild(document.createTextNode(
        i18n
          ? i18n.t('chartTipThreshold', { limit: best.limit.toFixed(1), status: statusStr })
          : best.limit.toFixed(1) + ' kgf threshold · ' + best.status
      ));
      tip.appendChild(document.createElement('br'));
      tip.appendChild(document.createTextNode(
        i18n
          ? i18n.t('chartTipLine', { out: best.out.toFixed(1), net: Math.abs(best.net).toFixed(1), dir: dirStr })
          : best.out.toFixed(1) + ' m from spool · ' + Math.abs(best.net).toFixed(1) + ' m net ' + (best.net < 0 ? 'in' : 'out')
      ));
      const tx = Math.max(0, Math.min(hx + 10, w - tip.offsetWidth));
      tip.style.transform = `translate(${tx}px,${Tp - 4}px)`;
    }
  } else if (tip) {
    tip.hidden = true;
  }
}
