// Procedural Web Audio engine: struck-metal recipes for drag clicks and bail clacks,
// plus band-passed noise for braid hiss. Everything is synthesized locally.

export function dragMix(s) {
  return {
    click: 0.16 + 0.26 * Math.sqrt(s),
    hiss: 0.12 * Math.pow(s, 1.3),
    freq: 1800 + 3200 * s,
  };
}

// hits: [start s, level, noise level, noise decay s, [[mode Hz, level, decay s], ...]]
export function strikeBuffer(c, len, hits, seed, level) {
  const sr = c.sampleRate;
  const n = Math.ceil(len * sr);
  const buf = c.createBuffer(1, n, sr);
  const d = buf.getChannelData(0);
  let r = seed;
  let peak = 0;

  function rnd() {
    r = (r * 16807) % 2147483647;
    return r / 1073741823.5 - 1;
  }

  hits.forEach((h) => {
    for (let i = Math.round(h[0] * sr); i < n; i++) {
      const t = i / sr - h[0];
      let v = h[2] * rnd() * Math.exp(-t / h[3]);
      for (let k = 0; k < h[4].length; k++) {
        const m = h[4][k];
        v += m[1] * Math.exp(-t / m[2]) * Math.sin(2 * Math.PI * m[0] * t);
      }
      d[i] += h[1] * v;
    }
  });

  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
  const fade = Math.max(1, Math.round(sr * 0.002));
  const norm = peak > 0 ? level / peak : 0;
  for (let i = 0; i < n; i++) d[i] = d[i] * norm * Math.min(1, (n - i) / fade);
  return buf;
}

export function createAudioEngine({ dragTeeth, onToggle }) {
  const SND = {
    on: true,
    ctx: null,
    out: null,
    clickBus: null,
    buf: null,
    drag: null,
    acc: 0,
    tooth: 0,
    idle: 0,
    count: 0,
  };

  try {
    SND.on = localStorage.getItem('reel-sound') !== 'off';
  } catch (e) {}

  function makeSounds(c) {
    const b = { click: [] };
    for (let k = 0; k < dragTeeth; k++) {
      const j = 1 + 0.006 * Math.sin(k * 2.39 + 0.7);
      b.click.push(
        strikeBuffer(
          c,
          0.016,
          [[0, 1, 0.8, 0.00025, [[2400 * j, 0.55, 0.003], [3650 * j, 0.8, 0.0022], [5300 * j, 0.6, 0.0015], [7900 * j, 0.35, 0.0009]]]],
          12345,
          0.92 + 0.08 * Math.cos(k * 1.71)
        )
      );
    }
    b.bailOpen = strikeBuffer(
      c,
      0.14,
      [[0, 1, 1, 0.001, [[380, 0.6, 0.014], [1150, 0.5, 0.009], [2600, 0.55, 0.006], [4100, 0.4, 0.004], [6500, 0.25, 0.0025], [3300, 0.12, 0.03]]]],
      4242,
      1
    );
    b.bailClose = strikeBuffer(
      c,
      0.14,
      [
        [0, 1, 1, 0.0008, [[450, 0.5, 0.012], [1400, 0.5, 0.008], [3000, 0.6, 0.005], [4800, 0.45, 0.003], [7600, 0.3, 0.0018], [3300, 0.14, 0.03]]],
        [0.009, 0.4, 0.8, 0.0006, [[1400, 0.4, 0.006], [3000, 0.5, 0.004], [4800, 0.4, 0.0025]]],
      ],
      777,
      1
    );
    const n = Math.round(c.sampleRate * 2);
    b.noise = c.createBuffer(1, n, c.sampleRate);
    const d = b.noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function soundCtx() {
    if (!SND.on) return null;
    if (!SND.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
      try {
        const c = new AC();
        const comp = c.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.knee.value = 8;
        comp.ratio.value = 3.5;
        comp.attack.value = 0.003;
        comp.release.value = 0.15;
        SND.out = c.createGain();
        SND.out.connect(comp);
        comp.connect(c.destination);
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 10000;
        lp.Q.value = 0.7;
        lp.connect(SND.out);
        SND.clickBus = c.createGain();
        SND.clickBus.gain.value = 0.2;
        SND.clickBus.connect(lp);
        SND.buf = makeSounds(c);
        SND.ctx = c;
      } catch (e) {
        SND.ctx = null;
        return null;
      }
    }
    if (SND.ctx.state !== 'running') {
      try {
        const pr = SND.ctx.resume();
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) {}
    }
    SND.idle = performance.now();
    return SND.ctx;
  }

  function playBuffer(name, level) {
    const c = soundCtx();
    if (!c) return;
    const src = c.createBufferSource();
    const g = c.createGain();
    src.buffer = SND.buf[name];
    g.gain.value = level;
    src.connect(g);
    g.connect(SND.out);
    src.start(c.currentTime);
    SND.count++;
  }

  function bailSound(open) {
    playBuffer(open ? 'bailOpen' : 'bailClose', 0.55);
  }

  function dragSound(teeth, dt, lineSpeedMs) {
    const s = Math.min(1, lineSpeedMs / 4.5);
    if (!SND.on || (!SND.drag && s === 0)) return;
    const c = soundCtx();
    if (!c) return;
    let V = SND.drag;
    const now = c.currentTime;
    if (!V) {
      const src = c.createBufferSource();
      const bp = c.createBiquadFilter();
      const g = c.createGain();
      src.buffer = SND.buf.noise;
      src.loop = true;
      bp.type = 'bandpass';
      bp.Q.value = 0.8;
      bp.frequency.value = 1800;
      g.gain.value = 0;
      src.connect(bp);
      bp.connect(g);
      g.connect(SND.out);
      src.start(now);
      V = SND.drag = { src, bp, hiss: g, next: 0 };
    }
    const mix = dragMix(s);
    V.hiss.gain.setTargetAtTime(mix.hiss, now, 0.04);
    V.bp.frequency.setTargetAtTime(mix.freq, now, 0.04);
    SND.clickBus.gain.setTargetAtTime(mix.click, now, 0.03);

    let cur = V.next;
    if (cur < now + 0.015 || cur > now + 0.2) cur = now + 0.03;
    const a = SND.acc + teeth;
    const n = Math.floor(a);
    if (n && c.state === 'running') {
      const capped = Math.min(n, 32);
      for (let k = 1; k <= capped; k++) {
        const b = c.createBufferSource();
        b.buffer = SND.buf.click[SND.tooth++ % dragTeeth];
        b.connect(SND.clickBus);
        b.start(cur + ((k - SND.acc) / teeth) * dt);
      }
      SND.count += capped;
    }
    SND.acc = a - n;
    V.next = cur + dt;
  }

  function stopDrag(now) {
    const V = SND.drag;
    if (!V) return;
    SND.drag = null;
    SND.acc = 0;
    try {
      const t = SND.ctx.currentTime;
      V.hiss.gain.cancelScheduledValues(t);
      if (now) {
        V.hiss.gain.value = 0;
        V.src.stop();
        SND.clickBus.gain.cancelScheduledValues(t);
        SND.clickBus.gain.value = 0;
      } else {
        V.hiss.gain.setTargetAtTime(0, t, 0.05);
        V.src.stop(t + 0.4);
      }
    } catch (e) {}
  }

  function setSound(on) {
    SND.on = on;
    try { localStorage.setItem('reel-sound', on ? 'on' : 'off'); } catch (e) {}
    if (onToggle) onToggle(on);
    if (on) soundCtx();
    else {
      stopDrag(true);
      if (SND.ctx) { try { SND.ctx.suspend(); } catch (e) {} }
    }
  }

  function soundIdle(now) {
    if (SND.ctx && !SND.drag && SND.ctx.state === 'running' && now - SND.idle > 5000) {
      SND.idle = now;
      try { SND.ctx.suspend(); } catch (e) {}
    }
  }

  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => {
    window.addEventListener(ev, () => { if (SND.on && !SND.ctx) soundCtx(); }, true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && SND.ctx) {
      stopDrag(true);
      try { SND.ctx.suspend(); } catch (e) {}
    }
  });

  let lastWarnAt = 0;

  function playWarningTick(stressPct) {
    if (!SND.on) return;
    const nowMs = performance.now();
    const minInterval = stressPct > 82 ? 170 : 280;
    if (nowMs - lastWarnAt < minInterval) return;
    lastWarnAt = nowMs;
    const c = soundCtx();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    const baseHz = 420 + (stressPct / 100) * 340;
    osc.frequency.setValueAtTime(baseHz, t);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.72, t + 0.065);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.07);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1200;
    bp.Q.value = 2.0;
    osc.connect(bp);
    bp.connect(g);
    g.connect(SND.out);
    osc.start(t);
    osc.stop(t + 0.075);
  }

  // Sharp braid-snap crack + deep cinematic GTA-style descending low-pass boom
  function playEscapeSound() {
    if (!SND.on) return;
    const c = soundCtx();
    if (!c) return;
    const t = c.currentTime;

    // 1. High-tension braid snap crack
    if (SND.buf && SND.buf.noise) {
      const nSrc = c.createBufferSource();
      nSrc.buffer = SND.buf.noise;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400, t);
      bp.frequency.exponentialRampToValueAtTime(700, t + 0.08);
      bp.Q.value = 1.4;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.65, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      nSrc.connect(bp);
      bp.connect(ng);
      ng.connect(SND.out);
      nSrc.start(t);
      nSrc.stop(t + 0.1);
    }

    // 2. Deep slow-mo "WASTED" cinematic sub-bass drop
    const sub = c.createOscillator();
    const sub2 = c.createOscillator();
    const lp = c.createBiquadFilter();
    const g = c.createGain();
    sub.type = 'sine';
    sub2.type = 'triangle';
    sub.frequency.setValueAtTime(92, t + 0.03);
    sub.frequency.exponentialRampToValueAtTime(32, t + 1.45);
    sub2.frequency.setValueAtTime(138, t + 0.03);
    sub2.frequency.exponentialRampToValueAtTime(48, t + 1.45);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, t + 0.03);
    lp.frequency.exponentialRampToValueAtTime(85, t + 1.45);
    g.gain.setValueAtTime(0.001, t + 0.03);
    g.gain.linearRampToValueAtTime(0.55, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.55);
    sub.connect(lp);
    sub2.connect(lp);
    lp.connect(g);
    g.connect(SND.out);
    sub.start(t + 0.03);
    sub2.start(t + 0.03);
    sub.stop(t + 1.6);
    sub2.stop(t + 1.6);
    SND.count++;
  }

  // Celebratory emerald-gold ascending chime on landing the catch at the rod
  function playVictorySound() {
    if (!SND.on) return;
    const c = soundCtx();
    if (!c) return;
    const t = c.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const start = t + idx * 0.095;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.24 : 0.16, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, start + (idx === notes.length - 1 ? 0.95 : 0.42));
      osc.connect(g);
      g.connect(SND.out);
      osc.start(start);
      osc.stop(start + 1.0);
    });
    SND.count++;
  }

  // Layered water surge splash / tail kick with 4 randomized variations (avoids repetition)
  let splashVar = 0;
  function playSurgeSplash(intensity = 0.7) {
    if (!SND.on) return;
    const c = soundCtx();
    if (!c) return;
    const t = c.currentTime;
    const amp = Math.max(0.25, Math.min(1, Number(intensity) || 0.7));
    const v = splashVar++ % 4;
    const freqMul = [0.92, 1.0, 1.09, 0.96][v];

    // 1. Body water thump (sub-splash impact)
    const thump = c.createOscillator();
    const tg = c.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(145 * freqMul, t);
    thump.frequency.exponentialRampToValueAtTime(48 * freqMul, t + 0.14);
    tg.gain.setValueAtTime(0.001, t);
    tg.gain.linearRampToValueAtTime(0.20 * amp, t + 0.012);
    tg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    thump.connect(tg);
    tg.connect(SND.out);
    thump.start(t);
    thump.stop(t + 0.18);

    // 2. Frothy spray tail (band-passed noise sweep)
    if (SND.buf && SND.buf.noise) {
      const nSrc = c.createBufferSource();
      nSrc.buffer = SND.buf.noise;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(1950 * freqMul, t);
      bp.frequency.exponentialRampToValueAtTime(620 * freqMul, t + 0.24);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.22 * amp, t + 0.018);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      nSrc.connect(bp);
      bp.connect(ng);
      ng.connect(SND.out);
      nSrc.start(t, (v * 0.37) % 1.4, 0.28);
    }
    SND.count++;
  }

  // Distinct double low-pulse anticipation cue when the catch telegraphs a counter-surge
  function playTelegraphCue() {
    if (!SND.on) return;
    const c = soundCtx();
    if (!c) return;
    const t = c.currentTime;
    [0, 0.13].forEach((offset, idx) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      const hz = idx === 0 ? 220 : 277.18;
      osc.frequency.setValueAtTime(hz, t + offset);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.88, t + offset + 0.09);
      g.gain.setValueAtTime(0.001, t + offset);
      g.gain.linearRampToValueAtTime(0.13, t + offset + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + offset + 0.1);
      osc.connect(g);
      g.connect(SND.out);
      osc.start(t + offset);
      osc.stop(t + offset + 0.11);
    });
    SND.count++;
  }

  // Ascending pentatonic harmonic reward cue when completing a clean Lift -> Drop & Reel pump
  function playPumpCue(pumpCount = 1) {
    if (!SND.on) return;
    const c = soundCtx();
    if (!c) return;
    const t = c.currentTime;
    const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const baseIdx = Math.min(scale.length - 2, Math.max(0, (Math.round(pumpCount) || 1) - 1));
    [scale[baseIdx], scale[baseIdx + 1]].forEach((freq, i) => {
      const start = t + i * 0.065;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.14, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 0.22);
      osc.connect(g);
      g.connect(SND.out);
      osc.start(start);
      osc.stop(start + 0.24);
    });
    SND.count++;
  }

  return {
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
  };
}
