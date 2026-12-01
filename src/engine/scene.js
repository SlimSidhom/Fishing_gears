import * as T from '../../vendor/three.module.min.js';
import { createI18n, getInitialLang } from '../ui/i18n.js';

export function createSceneContext({ canvas, app, scaleEl, lineEl }) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (err) {
    const f = document.createElement('p');
    f.className = 'fail';
    f.textContent = createI18n(getInitialLang()).t('webglFail');
    app.appendChild(f);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 16000);

  // Studio photography environment (crisp specular light strips, negative fill, subtle emerald-cool bounce & warm rim)
  (function buildEnvironment() {
    const env = new T.Scene();
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#ffffff');
    grad.addColorStop(0.22, '#dce2e8');
    grad.addColorStop(0.45, '#86909a');
    grad.addColorStop(0.56, '#394048');
    grad.addColorStop(0.74, '#1a2026');
    grad.addColorStop(1.0, '#0c1014');
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    env.add(new T.Mesh(new T.SphereGeometry(80, 48, 24), new T.MeshBasicMaterial({ map: tex, side: T.BackSide })));

    function strip(w, h, x, y, z, r, gCol, b) {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(r, gCol === undefined ? r : gCol, b === undefined ? r : b), side: T.DoubleSide })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      env.add(m);
    }

    // Crisp studio softboxes & specular strips (gives clean linear highlights on gunmetal, chrome & anodized teal)
    strip(50, 18, 0, 46, -12, 6.2, 6.3, 6.5);          // bright overhead key softbox
    strip(10, 48, 44, 14, -24, 5.2, 5.3, 5.5);         // sharp front-left specular strip (spool & bail gleam)
    strip(12, 42, -46, 10, -20, 3.6, 3.7, 3.9);        // rear body & guard specular strip
    strip(68, 26, 4, 10, -56, 2.35, 2.42, 2.52);        // broad bright studio viewer fill (keeps satin silver bright)
    strip(42, 10, -4, 12, 52, 3.2, 3.05, 2.75);        // warm-white back rim separation
    strip(28, 12, 30, -24, -28, 0.55, 1.35, 1.25);     // subtle emerald-cool bounce light
    strip(26, 20, -18, -38, 16, 0.72, 0.78, 0.85);     // soft neutral floor bounce
    // Gentle side tonal cards (soft studio contrast without turning silver/chrome dark)
    strip(16, 40, 28, 2, -46, 0.72, 0.76, 0.82);
    strip(16, 40, -32, 4, 42, 0.65, 0.70, 0.76);

    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.032).texture;
    pm.dispose();
  })();

  const hemi = new T.HemisphereLight(0xf6f9fc, 0x384048, 0.48);
  scene.add(hemi);

  const key = new T.DirectionalLight(0xffffff, 1.55);
  key.position.set(10, 26, -22);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  scene.add(key);
  scene.add(key.target);

  const fill = new T.DirectionalLight(0xd9eeec, 0.42);
  fill.position.set(-18, 8, -24);
  scene.add(fill);

  const rim = new T.DirectionalLight(0xfff4e6, 0.65);
  rim.position.set(-8, 14, 28);
  scene.add(rim);

  // Subtle soft radial studio contact shadow disc beneath the reel
  const studioFloor = (function buildStudioFloor() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 8, 128, 128, 124);
    grad.addColorStop(0.0, 'rgba(6, 12, 16, 0.58)');
    grad.addColorStop(0.38, 'rgba(8, 14, 18, 0.30)');
    grad.addColorStop(0.72, 'rgba(8, 14, 18, 0.08)');
    grad.addColorStop(1.0, 'rgba(8, 14, 18, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, -6.2, 0);
    m.scale.set(22, 18, 1);
    m.renderOrder = -1;
    scene.add(m);
    return m;
  })();

  function setStudioFloor(visible) {
    studioFloor.visible = !!visible;
  }

  function setTheme(theme) {
    const isLight = theme === 'light';
    renderer.toneMappingExposure = isLight ? 1.0 : 1.06;
    hemi.intensity = isLight ? 0.52 : 0.42;
    hemi.groundColor.setHex(isLight ? 0x626c76 : 0x242e34);
    key.intensity = isLight ? 1.48 : 1.58;
    fill.intensity = isLight ? 0.50 : 0.44;
    rim.intensity = isLight ? 0.52 : 0.85;
    studioFloor.material.opacity = isLight ? 0.34 : 0.52;
  }

  function fitShadow(center, half) {
    const s = key.shadow.camera;
    key.target.position.copy(center);
    key.position.set(center.x + 10, center.y + 26, center.z - 22);
    s.left = -half;
    s.right = half;
    s.top = half;
    s.bottom = -half;
    s.near = 1;
    s.far = 90 + half * 2;
    s.updateProjectionMatrix();
  }

  const cur = { target: new T.Vector3(), r: 30, theta: 2.84, phi: 1.44 };
  const goal = { target: new T.Vector3(), r: 30, theta: 2.84, phi: 1.44 };
  const home = { target: new T.Vector3(), r: 30, theta: 2.84, phi: 1.44 };
  const R_MIN = 1.2;
  const R_MAX = 5000;
  const view = { w: 1, h: 1, offX: 0, offY: 0, fx: 1, fy: 1 };
  const box = new T.Box3();
  const sph = new T.Sphere();

  function fitRadius(radius) {
    const half = (camera.fov * Math.PI) / 360;
    const t = Math.tan(half);
    return radius / Math.sin(Math.min(Math.atan(t * view.fy), Math.atan(t * view.fx)));
  }

  function nearestAngle(a, ref) {
    return a + Math.PI * 2 * Math.round((ref - a) / (Math.PI * 2));
  }

  const shakeTargetTmp = new T.Vector3();
  const BASE_FOV = 30;
  let appliedFov = BASE_FOV;

  function applyCamera(feel) {
    const sx = feel && Number.isFinite(feel.shakeX) ? feel.shakeX : 0;
    const sy = feel && Number.isFinite(feel.shakeY) ? feel.shakeY : 0;
    const sr = feel && Number.isFinite(feel.shakeRoll) ? feel.shakeRoll : 0;
    const fovOff = feel && Number.isFinite(feel.fovOffset) ? feel.fovOffset : 0;

    // Dirty-flag FOV update so projection matrix only recalculates when surge FOV changes meaningfully
    const nextFov = BASE_FOV + fovOff;
    if (Math.abs(nextFov - appliedFov) > 0.015) {
      appliedFov = nextFov;
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }

    const sp = Math.sin(cur.phi);
    const amp = cur.r * 0.014;
    shakeTargetTmp.set(
      cur.target.x + sx * amp * 0.45,
      cur.target.y + sy * amp * 0.65,
      cur.target.z
    );
    camera.position.set(
      shakeTargetTmp.x + cur.r * sp * Math.sin(cur.theta),
      shakeTargetTmp.y + cur.r * Math.cos(cur.phi),
      shakeTargetTmp.z + cur.r * sp * Math.cos(cur.theta)
    );
    camera.lookAt(shakeTargetTmp);
    if (sr !== 0) camera.rotateZ(sr);
    camera.updateMatrixWorld();
  }

  function snap() {
    cur.target.copy(goal.target);
    cur.r = goal.r;
    cur.theta = goal.theta;
    cur.phi = goal.phi;
  }

  function computeHome(pickables) {
    box.makeEmpty();
    pickables.forEach((m) => { box.expandByObject(m); });
    box.getBoundingSphere(sph);
    home.target.copy(sph.center);
    home.target.y += 0.85;
    // Phones frame the reel tighter: the whole-scene sphere includes the rod section and leaves the reel tiny
    home.r = Math.min(R_MAX, fitRadius(sph.radius * (view.compact ? 0.8 : 1.02)));
    fitShadow(sph.center, sph.radius * 1.05);
    studioFloor.position.set(sph.center.x, box.min.y - 0.45, sph.center.z);
    const span = Math.max(16, sph.radius * 2.25);
    studioFloor.scale.set(span, span * 0.82, 1);
  }

  function goHome(pickables, instant) {
    computeHome(pickables);
    goal.target.copy(home.target);
    goal.r = home.r;
    goal.theta = nearestAngle(home.theta, cur.theta);
    goal.phi = home.phi;
    if (instant) snap();
  }

  function frameParts(parts, ids, th, ph, k) {
    box.makeEmpty();
    ids.forEach((id) => { parts[id].meshes.forEach((m) => { box.expandByObject(m); }); });
    box.getBoundingSphere(sph);
    goal.target.copy(sph.center);
    goal.r = Math.max(2.5, Math.min(R_MAX, fitRadius(sph.radius * k)));
    goal.theta = nearestAngle(th, cur.theta);
    goal.phi = ph;
  }

  function flyTo(parts, info, id) {
    box.makeEmpty();
    parts[id].meshes.forEach((m) => { box.expandByObject(m); });
    box.getBoundingSphere(sph);
    goal.target.copy(sph.center);
    goal.r = Math.max(4.5, Math.min(R_MAX, fitRadius(sph.radius * 1.9)));
    const pv = info[id].view;
    goal.theta = nearestAngle(pv[0], cur.theta);
    goal.phi = pv[1];
  }

  function pan(dx, dy) {
    const k = (2 * cur.r * Math.tan((camera.fov * Math.PI) / 360)) / view.h;
    const e = camera.matrixWorld.elements;
    goal.target.x += (-dx * e[0] + dy * e[4]) * k;
    goal.target.y += (-dx * e[1] + dy * e[5]) * k;
    goal.target.z += (-dx * e[2] + dy * e[6]) * k;
  }

  function zoom(factor, hitPoint, pullToHome = true) {
    const nr = Math.max(R_MIN, Math.min(R_MAX, goal.r * factor));
    const f = nr / goal.r;
    if (f < 1 && hitPoint) goal.target.lerp(hitPoint, 1 - f);
    else if (f > 1 && pullToHome) goal.target.lerp(home.target, Math.min(1, (f - 1) * 0.6));
    goal.r = nr;
  }

  function resize() {
    const w = app.clientWidth;
    const h = app.clientHeight;
    if (!w || !h) return;
    const pr = document.getElementById('panel').getBoundingClientRect();
    const ar = app.getBoundingClientRect();
    const tr = document.querySelector('.title').getBoundingClientRect();
    view.w = w; view.h = h; view.offX = 0; view.offY = 0;
    let freeW = w;
    let freeH = h;
    if (pr.height > h * 0.6) {
      freeW = Math.max(200, pr.left - ar.left);
      view.offX = (w - freeW) / 2;
    } else {
      // Phones: the line chip sits under the title, and the reel is framed below it
      lineEl.style.bottom = 'auto';
      lineEl.style.top = Math.round(tr.bottom - ar.top + 8) + 'px';
      const chipH = lineEl.hidden ? 0 : lineEl.offsetHeight + 8;
      const top = tr.bottom - ar.top + chipH;
      const bottom = pr.top - ar.top;
      freeH = Math.max(160, bottom - top);
      view.offY = (h - (top + bottom)) / 2;
    }
    view.fx = freeW / h;
    view.fy = freeH / h;
    const isDesktop = pr.height > h * 0.6;
    view.compact = !isDesktop;
    const sb = isDesktop ? 18 : Math.round(ar.bottom - pr.top + 10);
    scaleEl.style.bottom = sb + 'px';
    if (isDesktop) { lineEl.style.top = ''; lineEl.style.bottom = (sb + 56) + 'px'; }
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, view.offX, view.offY, w, h);
    camera.updateProjectionMatrix();
  }

  const scaleBar = scaleEl.firstChild;
  const scaleText = scaleEl.lastChild;
  let scaleShown = 0;
  function updateScale() {
    const pxPerMm = view.h / (2 * cur.r * Math.tan((camera.fov * Math.PI) / 360)) / 10;
    const steps = [1, 2, 5, 10, 20, 50, 100, 200];
    let mm = steps[steps.length - 1];
    for (let i = 0; i < steps.length; i++) {
      if (steps[i] * pxPerMm >= 56) { mm = steps[i]; break; }
    }
    const w = Math.round(mm * pxPerMm);
    if (w === scaleShown) return;
    scaleShown = w;
    scaleBar.style.width = w + 'px';
    scaleText.textContent = mm + ' mm';
  }

  return {
    renderer,
    scene,
    camera,
    cur,
    goal,
    home,
    view,
    R_MIN,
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
    setTheme,
  };
}
