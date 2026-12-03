import * as T from '../../vendor/three.module.min.js';
import { makeBrushedMetalTex, makeEvaFoamTex, makeMetalFlakeBump } from './textures.js';

// Shared material templates sampled from official 2025 Daiwa Emeraldas Air studio photography.
// Each part clones at most one material per finish key during finalization,
// avoiding per-mesh material bloat while still allowing independent per-part
// highlighting, X-ray transparency, and cutaway clipping.
function metal(color, rough, extra, key) {
  const o = { color, metalness: 1, roughness: rough, side: T.DoubleSide, ...extra };
  const mat = new T.MeshPhysicalMaterial(o);
  mat.userData.matKey = key;
  return mat;
}

function matte(color, rough, extra, key) {
  const mat = new T.MeshPhysicalMaterial({ color, metalness: 0, roughness: rough, side: T.DoubleSide, ...extra });
  mat.userData.matKey = key;
  return mat;
}

const TEMPLATE_FACTORIES = {
  body: () => metal(0x6b747d, 0.30, {
    metalness: 0.78,
    clearcoat: 0.48,
    clearcoatRoughness: 0.22,
    bumpMap: makeMetalFlakeBump(),
    bumpScale: 0.012,
  }, 'body'),
  silver: () => metal(0xe2e6ea, 0.19, {
    metalness: 0.96,
    bumpMap: makeBrushedMetalTex(),
    bumpScale: 0.004,
  }, 'silver'),
  chrome: () => metal(0xebeff2, 0.13, {
    metalness: 1.0,
    clearcoat: 0.24,
    clearcoatRoughness: 0.10,
  }, 'chrome'),
  dark: () => metal(0x363b42, 0.36, { metalness: 0.82 }, 'dark'),
  black: () => metal(0x1b1e22, 0.42, { metalness: 0.45 }, 'black'),
  charcoal: () => metal(0x262a2f, 0.68, { metalness: 0.18 }, 'charcoal'),
  rubber: () => matte(0x141619, 0.84, null, 'rubber'),
  eva: () => matte(0x181a1d, 0.90, {
    bumpMap: makeEvaFoamTex(),
    bumpScale: 0.025,
  }, 'eva'),
  teal: () => metal(0x00a496, 0.20, {
    metalness: 0.88,
    clearcoat: 0.75,
    clearcoatRoughness: 0.14,
  }, 'teal'),
  steel: () => metal(0x959ca4, 0.28, { metalness: 0.95 }, 'steel'),
  brass: () => metal(0xc4a35a, 0.28, { metalness: 0.96 }, 'brass'),
  bronze: () => metal(0xac7c40, 0.34, { metalness: 0.92 }, 'bronze'),
  felt: () => matte(0x565a5f, 1.0, null, 'felt'),
  // Authentic 19 Shimano Stella SW 14000XG (STL-SW14000XG) photorealistic studio finishes
  // Calibrated directly against studio & macro photography (liquid gunmetal, mirror chrome, piano black, 24K gold, matte rubber)
  stellaGunmetal: () => metal(0x282d35, 0.18, {
    metalness: 0.88,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    bumpMap: makeMetalFlakeBump(),
    bumpScale: 0.0045,
  }, 'stellaGunmetal'),
  stellaChrome: () => metal(0xf5f8fc, 0.11, {
    metalness: 0.94,
    clearcoat: 0.92,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.85,
  }, 'stellaChrome'),
  stellaBlack: () => metal(0x0c0e13, 0.15, {
    metalness: 0.65,
    clearcoat: 0.92,
    clearcoatRoughness: 0.06,
  }, 'stellaBlack'),
  stellaObsidian: () => metal(0x16191e, 0.16, {
    metalness: 0.88,
    clearcoat: 0.85,
    clearcoatRoughness: 0.10,
  }, 'stellaObsidian'),
  stellaArborGold: () => metal(0xd9a83c, 0.21, {
    metalness: 0.94,
    clearcoat: 0.34,
    clearcoatRoughness: 0.14,
    bumpMap: makeBrushedMetalTex(),
    bumpScale: 0.003,
  }, 'stellaArborGold'),
  stellaGold: () => metal(0xe4be5a, 0.15, {
    metalness: 0.96,
    clearcoat: 0.42,
    clearcoatRoughness: 0.08,
    bumpMap: makeBrushedMetalTex(),
    bumpScale: 0.003,
  }, 'stellaGold'),
  stellaDeepGold: () => metal(0xb58a34, 0.28, {
    metalness: 0.92,
    clearcoat: 0.24,
  }, 'stellaDeepGold'),
  stellaDlc: () => metal(0x262c34, 0.15, {
    metalness: 0.94,
    clearcoat: 0.55,
    clearcoatRoughness: 0.10,
  }, 'stellaDlc'),
  stellaKnobRubber: () => matte(0x1b1d21, 0.86, {
    metalness: 0.04,
    bumpMap: makeEvaFoamTex(),
    bumpScale: 0.007,
  }, 'stellaKnobRubber'),
  stellaGlossBlack: () => matte(0x0a0c10, 0.09, {
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  }, 'stellaGlossBlack'),
  stellaAccent: () => metal(0x15191f, 0.28, {
    metalness: 0.72,
    clearcoat: 0.60,
  }, 'stellaAccent'),
  stellaNavy: () => metal(0x282d35, 0.18, {
    metalness: 0.88,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    bumpMap: makeMetalFlakeBump(),
    bumpScale: 0.0045,
  }, 'stellaNavy'),
  stellaCarbon: () => matte(0x212429, 0.72, { metalness: 0.22 }, 'stellaCarbon'),
  stellaHeatSink: () => metal(0xc2c9d2, 0.28, {
    metalness: 0.92,
    bumpMap: makeBrushedMetalTex(),
    bumpScale: 0.006,
  }, 'stellaHeatSink'),
};

const TEMPLATES = {};

export const MAT = Object.fromEntries(
  Object.keys(TEMPLATE_FACTORIES).map((k) => [
    k,
    () => {
      if (!TEMPLATES[k]) TEMPLATES[k] = TEMPLATE_FACTORIES[k]();
      return TEMPLATES[k];
    },
  ])
);

export function latheX(pts, seg) {
  const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[1], p[0])), seg || 128);
  g.rotateZ(-Math.PI / 2);
  return g;
}

export function latheY(pts, seg) {
  return new T.LatheGeometry(pts.map((p) => new T.Vector2(p[1], p[0])), seg || 128);
}

export function latheZ(pts, seg) {
  const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(p[1], p[0])), seg || 128);
  g.rotateX(Math.PI / 2);
  return g;
}

export function curve(pts, n) {
  const c = new T.SplineCurve(pts.map((p) => new T.Vector2(p[0], p[1])));
  return c.getPoints(n || pts.length * 6).map((v) => [v.x, v.y]);
}

export function cylX(r, a, b, seg) {
  const g = new T.CylinderGeometry(r, r, b - a, seg || 64);
  g.rotateZ(-Math.PI / 2);
  g.translate((a + b) / 2, 0, 0);
  return g;
}

export function cylZ(r, a, b, seg) {
  const g = new T.CylinderGeometry(r, r, b - a, seg || 64);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, (a + b) / 2);
  return g;
}

export function ring(axis, a, rin, rout, t, seg) {
  const e = Math.min(0.02, t / 3, (rout - rin) / 2);
  const pts = [
    [a, rin], [a, rout - e], [a + e, rout], [a + t - e, rout],
    [a + t, rout - e], [a + t, rin], [a, rin],
  ];
  return axis === 'x' ? latheX(pts, seg || 96) : latheZ(pts, seg || 96);
}

export function torusX(r, tube, x) {
  const g = new T.TorusGeometry(r, tube, 16, 160);
  g.rotateY(Math.PI / 2);
  g.translate(x, 0, 0);
  return g;
}

export function torusZ(r, tube, z) {
  const g = new T.TorusGeometry(r, tube, 16, 160);
  g.translate(0, 0, z);
  return g;
}

export function taperTube(path, seg, radial, r0, r1) {
  const fr = path.computeFrenetFrames(seg, false);
  const pos = [];
  const uvs = [];
  const idx = [];
  const c = new T.Vector3();
  const nrm = new T.Vector3();
  for (let a = 0; a <= seg; a++) {
    const t = a / seg;
    const r = r0 + (r1 - r0) * t * t * (3 - 2 * t);
    path.getPointAt(t, c);
    for (let b = 0; b <= radial; b++) {
      const v = (b / radial) * Math.PI * 2;
      const sn = Math.sin(v);
      const cs = -Math.cos(v);
      nrm.copy(fr.normals[a]).multiplyScalar(cs).addScaledVector(fr.binormals[a], sn).normalize();
      pos.push(c.x + r * nrm.x, c.y + r * nrm.y, c.z + r * nrm.z);
      uvs.push(b / radial, t);
    }
  }
  for (let a = 0; a < seg; a++) {
    for (let b = 0; b < radial; b++) {
      const p0 = a * (radial + 1) + b;
      const p1 = (a + 1) * (radial + 1) + b;
      idx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function rodBetween(a, b, ra, rb) {
  const va = new T.Vector3(a[0], a[1], a[2]);
  const vb = new T.Vector3(b[0], b[1], b[2]);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const g = new T.CylinderGeometry(rb, ra, len, 40);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()));
  g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
  return g;
}

// Average normals across faces meeting at less than the crease angle,
// so bevels and curved walls shade smoothly while crisp edges stay sharp.
export function smooth(geo, deg) {
  if (geo.index) geo = geo.toNonIndexed();
  const pos = geo.attributes.position;
  const n = pos.count;
  const cos = Math.cos(((deg || 42) * Math.PI) / 180);
  const fn = new Float32Array(n * 3);
  const fw = new Float32Array(n * 3);
  const out = new Float32Array(n * 3);
  const a = new T.Vector3();
  const b = new T.Vector3();
  const c = new T.Vector3();
  const map = new Map();

  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    b.sub(a);
    c.sub(a);
    b.cross(c);
    const len = b.length() || 1;
    for (let k = 0; k < 3; k++) {
      const j = (i + k) * 3;
      fw[j] = b.x; fw[j + 1] = b.y; fw[j + 2] = b.z;
      fn[j] = b.x / len; fn[j + 1] = b.y / len; fn[j + 2] = b.z / len;
      const key = `${Math.round(pos.getX(i + k) * 2000)},${Math.round(pos.getY(i + k) * 2000)},${Math.round(pos.getZ(i + k) * 2000)}`;
      let list = map.get(key);
      if (!list) { list = []; map.set(key, list); }
      list.push(i + k);
    }
  }

  for (const list of map.values()) {
    for (let i = 0; i < list.length; i++) {
      const v = list[i] * 3;
      let x = 0; let y = 0; let z = 0;
      for (let k = 0; k < list.length; k++) {
        const u = list[k] * 3;
        if (fn[u] * fn[v] + fn[u + 1] * fn[v + 1] + fn[u + 2] * fn[v + 2] >= cos) {
          x += fw[u]; y += fw[u + 1]; z += fw[u + 2];
        }
      }
      const l = Math.sqrt(x * x + y * y + z * z) || 1;
      out[v] = x / l; out[v + 1] = y / l; out[v + 2] = z / l;
    }
  }

  geo.setAttribute('normal', new T.BufferAttribute(out, 3));
  return geo;
}

export function extrude(shape, depth, bevel, crease) {
  const g = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 8,
    curveSegments: 48,
  });
  g.translate(0, 0, -depth / 2);
  return smooth(g, crease || 42);
}

export function poly(pts) {
  const sh = new T.Shape();
  pts.forEach((q, k) => {
    if (k) sh.lineTo(q[0], q[1]);
    else sh.moveTo(q[0], q[1]);
  });
  sh.closePath();
  return sh;
}

export function splineShape(pts) {
  const s = new T.Shape();
  const sp = new T.CatmullRomCurve3(
    pts.map((p) => new T.Vector3(p[0], p[1], 0)),
    true,
    'centripetal'
  ).getPoints(pts.length * 14);
  sp.forEach((v, i) => {
    if (i) s.lineTo(v.x, v.y);
    else s.moveTo(v.x, v.y);
  });
  s.closePath();
  return s;
}

export function ribbon(pts) {
  const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal');
  const n = pts.length * 12;
  const left = [];
  const right = [];
  for (let i = 0; i <= n; i++) {
    const p = c.getPoint(i / n);
    const t = c.getTangent(i / n);
    const l = Math.sqrt(t.x * t.x + t.y * t.y) || 1;
    const nx = -t.y / l;
    const ny = t.x / l;
    left.push([p.x + nx * p.z, p.y + ny * p.z]);
    right.push([p.x - nx * p.z, p.y - ny * p.z]);
  }
  const s = new T.Shape();
  const all = left.concat(right.reverse());
  all.forEach((q, k) => {
    if (k) s.lineTo(q[0], q[1]);
    else s.moveTo(q[0], q[1]);
  });
  s.closePath();
  return s;
}

// Merge an array of BufferGeometries into a single draw call, preserving UVs if present.
export function mergeGeometries(geometries) {
  const prepared = [];
  let totalVerts = 0;
  let hasUv = false;
  for (const raw of geometries) {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (g.attributes.uv) hasUv = true;
    prepared.push(g);
    totalVerts += g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  let offset = 0;
  let uvOffset = 0;
  for (const g of prepared) {
    const pos = g.attributes.position.array;
    const nrm = g.attributes.normal.array;
    const vertCount = g.attributes.position.count;
    positions.set(pos, offset);
    normals.set(nrm, offset);
    if (uvs) {
      if (g.attributes.uv) uvs.set(g.attributes.uv.array, uvOffset);
      uvOffset += vertCount * 2;
    }
    offset += pos.length;
    g.dispose();
  }

  const merged = new T.BufferGeometry();
  merged.setAttribute('position', new T.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new T.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  return merged;
}

// Repeat a base geometry across a list of { pos, rot } transforms into one merged mesh.
export function mergedInstances(parent, baseGeo, transforms, material) {
  const mat4 = new T.Matrix4();
  const pos = new T.Vector3();
  const euler = new T.Euler();
  const quat = new T.Quaternion();
  const scale = new T.Vector3(1, 1, 1);
  const parts = [];

  for (const tr of transforms) {
    const g = baseGeo.clone();
    pos.set(tr.pos ? tr.pos[0] : 0, tr.pos ? tr.pos[1] : 0, tr.pos ? tr.pos[2] : 0);
    if (tr.rot) {
      euler.set(tr.rot[0], tr.rot[1], tr.rot[2]);
      quat.setFromEuler(euler);
    } else {
      quat.identity();
    }
    mat4.compose(pos, quat, scale);
    g.applyMatrix4(mat4);
    parts.push(g);
  }
  baseGeo.dispose();

  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return mesh(parent, merged, material);
}

export function mesh(parent, geo, mat, pos, rot) {
  const m = new T.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function bearing(parent, axis, r, w, bore) {
  mesh(parent, ring(axis, -w / 2, r * 0.78, r, w), MAT.silver());
  mesh(parent, ring(axis, -w / 2 + 0.012, r * 0.52, r * 0.78, w - 0.024), MAT.black());
  mesh(parent, ring(axis, -w / 2, bore === undefined ? r * 0.36 : bore, r * 0.52, w), MAT.silver());
}

export function gearTeethZ(parent, count, radius, z, phase, tooth, material) {
  const transforms = [];
  for (let k = 0; k < count; k++) {
    const a = phase + (k / count) * Math.PI * 2;
    transforms.push({
      pos: [Math.cos(a) * radius, Math.sin(a) * radius, z],
      rot: [0, 0, a],
    });
  }
  return mergedInstances(parent, tooth, transforms, material);
}

export function screwZ(parent, pos, dir) {
  mesh(parent, latheZ([[0, 0.13], [0.05 * dir, 0.13], [0.08 * dir, 0.09], [0.08 * dir, 0]], 32), MAT.black(), pos);
  mesh(parent, cylZ(0.06, Math.min(0, -0.3 * dir), Math.max(0, -0.3 * dir), 16), MAT.steel(), pos);
}

// Share one material clone per (part, finishKey) instead of cloning per mesh,
// compute approximate millimetre envelopes, and collect pickable meshes.
export function finalizeParts({ order, parts, info, root }) {
  const pickables = [];
  root.updateMatrixWorld(true);

  for (const id of order) {
    const p = parts[id];
    p.base = p.g.position.clone();
    p.materials = [];
    const partMats = new Map();
    const size = new T.Box3();
    const inv = new T.Matrix4().copy(p.g.matrixWorld).invert();
    const rel = new T.Matrix4();
    const bb = new T.Box3();

    p.g.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.part = id;
      const key = o.material.userData && o.material.userData.matKey;
      let mat;
      if (key) {
        mat = partMats.get(key);
        if (!mat) {
          mat = o.material.clone();
          partMats.set(key, mat);
          p.materials.push(mat);
        }
      } else {
        mat = o.material.clone();
        p.materials.push(mat);
      }
      o.material = mat;
      p.meshes.push(o);
      pickables.push(o);
      o.geometry.computeBoundingBox();
      size.union(bb.copy(o.geometry.boundingBox).applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld)));
    });

    const d = size.getSize(new T.Vector3())
      .toArray()
      .sort((a, b) => b - a)
      .map((v) => {
        const mm = v * 10;
        return mm >= 10 ? String(Math.round(mm)) : mm.toFixed(1);
      });
    info[id].facts = info[id].facts.concat([['Approx. size', `${d.join(' × ')} mm`]]);
  }

  return pickables;
}
