import * as T from '../../vendor/three.module.min.js';

export function createSceneContext({ canvas, app, scaleEl, lineEl }) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (err) {
    const f = document.createElement('p');
    f.className = 'fail';
    f.textContent = 'This browser could not start WebGL, so the 3D model cannot be shown.';
    app.appendChild(f);
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 800);

  // Photo-studio environment (soft boxes on a graded backdrop), generated in code.
  (function buildEnvironment() {
    const env = new T.Scene();
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, '#d5d9de');
    grad.addColorStop(0.5, '#8d939b');
    grad.addColorStop(0.62, '#4a4f57');
    grad.addColorStop(1, '#17191d');
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    env.add(new T.Mesh(new T.SphereGeometry(80, 48, 24), new T.MeshBasicMaterial({ map: tex, side: T.BackSide })));

    function box(w, h, x, y, z, k) {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      env.add(m);
    }
    box(46, 22, 0, 44, -10, 5);      // overhead soft box
    box(18, 44, 44, 10, -26, 3.6);   // front-left strip
    box(16, 40, -46, 6, -22, 2.6);   // rear strip
    box(70, 36, 0, 8, -56, 1.5);     // broad fill from viewer's side
    box(36, 10, 0, 0, 52, 2.2);      // rim light from behind
    box(24, 24, 8, -40, -20, 0.7);   // floor bounce

    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.04).texture;
    pm.dispose();
  })();

  scene.add(new T.HemisphereLight(0xffffff, 0x3c4046, 0.45));
  const key = new T.DirectionalLight(0xffffff, 1.5);
  key.position.set(10, 26, -22);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  scene.add(key);
  scene.add(key.target);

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
  const R_MAX = 220;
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

  function applyCamera() {
    const sp = Math.sin(cur.phi);
    camera.position.set(
      cur.target.x + cur.r * sp * Math.sin(cur.theta),
      cur.target.y + cur.r * Math.cos(cur.phi),
      cur.target.z + cur.r * sp * Math.cos(cur.theta)
    );
    camera.lookAt(cur.target);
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
    home.r = Math.min(R_MAX, fitRadius(sph.radius * 0.9));
    fitShadow(sph.center, sph.radius * 1.05);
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

  function zoom(factor, hitPoint) {
    const nr = Math.max(R_MIN, Math.min(R_MAX, goal.r * factor));
    const f = nr / goal.r;
    if (f < 1 && hitPoint) goal.target.lerp(hitPoint, 1 - f);
    else if (f > 1) goal.target.lerp(home.target, Math.min(1, (f - 1) * 0.6));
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
      const top = tr.bottom - ar.top;
      const bottom = pr.top - ar.top;
      freeH = Math.max(160, bottom - top);
      view.offY = (h - (top + bottom)) / 2;
    }
    view.fx = freeW / h;
    view.fy = freeH / h;
    const sb = pr.height > h * 0.6 ? 18 : Math.round(ar.bottom - pr.top + 10);
    scaleEl.style.bottom = sb + 'px';
    lineEl.style.bottom = (sb + 34) + 'px';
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
  };
}
