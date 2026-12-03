import * as T from '../../vendor/three.module.min.js';
import {
  MAT,
  bearing,
  curve,
  cylX,
  cylZ,
  extrude,
  finalizeParts,
  gearTeethZ,
  latheX,
  latheY,
  latheZ,
  mesh,
  poly,
  ribbon,
  ring,
  screwZ,
  smooth,
  splineShape,
  taperTube,
  torusX,
  torusZ,
} from '../engine/geometry.js';
import {
  makeStellaDragMedallionTex,
  makeStellaLowerSkirtTex,
  makeStellaSpoolSkirtTex,
} from '../engine/textures.js';

// Official 19 Shimano Stella SW 14000XG (STL-SW14000XG · Schematic 51SF24U143X) in true 1:1 cm scale:
// - 6.2:1 Extra High Gear (XG), 134 cm/turn -> full pack radius = 134 / (2*pi*6.2) = 3.440 cm (68.8 mm OD)
// - 80 mm forged power handle arm (XG spec), 25 kgf max drag (X-Tough Drag + HeatSink 19645), 675 g, 13+1 S-ARB, 300 m PE 6
// - Photogrammetrically matched against official studio & macro photography (liquid gunmetal, mirror chrome, piano black, 24K gold, matte rubber)
export const STELLA_SPEC = {
  id: 'stella-sw-14000xg',
  gearRatio: 6.2,
  oscRatio: 0.46, // Worm shaft slow-oscillation lay
  gx: -2.05,
  gy: 1.0,
  kb: 6.75,
  arm: 8.0, // Official 80 mm forged handle shank on 14000XG!
  handleRest: 0.56,
  rotorRest: 0,
  stroke: 1.10, // Official 22.0 mm spool stroke (osc.position.x sweeps [-2.20, 0.00])
  bodyR: 2.68,
  bodyHalf: 1.52,
  guideX: 82,
  guideY: 8.2,
  rx: 7.12, // Aligned with rear flange (7.10) at rest & front flange (7.12) at -2.20 full back-stroke!
  ry: 4.42,
  wireR: 5.60,
  rollerTilt: 0.72,
  rollerRadius: 0.26,
  groove: 0.26 + 0.05,
  bailOpen: -2.92,
  dragTeeth: 24,
  lineCap: 300,
  lineStart: 260,
  lineR0: 2.25,
  lineRFull: 134 / (2 * Math.PI * 6.2),
  packX: 8.21, // Gold arbor line-winding bay: x = 7.10 .. 9.32 (22.2 mm wide)
  packLen: 2.22,
  lipX: 9.72,
  lipRadius: 3.58,
  wrapTipX: 8.85,
  rodOriginX: 9.52,
  rodOriginY: 11.96,
  braidSectionM: 10,
  braidColors: [0xf1d72a, 0x2b78f0, 0x2fbf5a, 0x8a52d8, 0xe23b3b],
  braidNames: ['yellow', 'blue', 'green', 'purple', 'red'],
};

export const STELLA_GROUPS = {
  spool:  { label: 'Spool and X-Tough drag', view: [2.05, 1.2] },
  rotor:  { label: 'SW Rotor and bail',      view: [2.4, 1.1] },
  body:   { label: 'Hagane body and gears',  view: [2.75, 1.25] },
  osc:    { label: 'Worm shaft oscillation', view: [0.6, 1.3] },
  handle: { label: 'Power handle',           view: [2.85, 1.35] },
};

const GROUP_ORDER = ['spool', 'rotor', 'body', 'osc', 'handle'];

export const STELLA_STRIP_STEPS = [
  { t: 'Drag Knob Assembly (19521)', v: [2.2, 1.3], p: ['dragKnob', 'dragSeal'],
    d: 'Sculpted gloss-black waterproof Drag Knob Assembly (#19521) with anodized gold nose cone and Drag Click (#19522). Dials up to 25 kgf of X-Tough Drag.' },
  { t: 'X-Tough Drag Stack & HeatSink (19645)', v: [2.2, 1.3], p: ['clip', 'wTop', 'felt1', 'wEar', 'felt2', 'wKey', 'felt3'],
    d: 'Dual-sided X-Tough carbon & stainless drag stack (#15769 Key Washer, #15770/15771/19641 Drag Washers A–C, #15772/19640 Drag Disks A–B) paired with the HeatSink (#19645).' },
  { t: 'AR-C Spool Assembly (19668)', v: [2.3, 1.3], p: ['spool', 'spoolBearing', 'click', 'shims'],
    d: 'Cold-forged Spool Shell (#19728) with mirror-chrome AR-C Spool Ring (#19729), warm anodized gold arbor, diagonal gold blade skirt cutouts, and stepped HeatSink collar (#19645).' },
  { t: 'Bail Assembly & Line Roller (19634 / 19652)', v: [2.5, 1.2], p: ['holderScrew', 'holder', 'wire', 'leverScrew', 'lever', 'collarA', 'collarB', 'roller', 'rollerBearing', 'spring'],
    d: 'One-piece mirror-chrome Bail Assembly (#19634), sculpted chrome Bail Arm (#19651), Bail Hold Support Guard (#19654), dark Titanium-DLC Line Roller (#19652) on twin S-ARB bearings (#7915), and helical Bail Spring (#19568).' },
  { t: 'Rotor Nut & Bearing Support (19655)', v: [2.3, 1.35], p: ['nutLock', 'nut'],
    d: 'Rotor Nut (#19655) with waterproof Bearing Retainer (#19573) and S-ARB shaft support bushing isolating the main shaft from the pinion.' },
  { t: 'SW Rotor & Chrome Guards (19649 / 19665)', v: [2.4, 1.35], p: ['rotor', 'friction'],
    d: 'High-rigidity liquid-gunmetal aluminum SW Rotor (#19649) with beveled U-arms, Rotor Brim (#19660), mirror-chrome Rotor Guards A & B (#19665/#19666), and Friction Ring (#19578).' },
  { t: '80 mm Power Handle & Egg Knob (19671 / 19661)', v: [2.85, 1.4], p: ['collar', 'handle', 'knobCap', 'knobScrew', 'knobBearingB', 'knob', 'knobBearingA'],
    d: '80 mm forged flat-blade Handle Shank (#19726), matte charcoal-black rubberized Egg Power Knob (#19661) on twin S-ARB bearings (#10424/#11706), and recessed gloss-black ID Plate (#15848) with twin stainless screws (#8174).' },
  { t: 'Roller Clutch Waterproof Assembly (19532 / 19533)', v: [2.4, 1.35], p: ['frontPlate', 'clutch', 'sleeve', 'bearingPF'],
    d: 'Clutch Water Proof Cover (#19612), X-Protect Roller Clutch Assembly (#19532), Roller Clutch Inner (#19607), and front X-Ship pinion S-ARB bearing (#14101).' },
  { t: 'Hagane Body & Mirror-Chrome Rear Protector (19670 / 19603)', v: [2.95, 1.3], p: ['guardScrews', 'guard', 'cap', 'plate', 'oring', 'bearingGA'],
    d: 'Sculpted V-tapered Hagane Body (#19670), contoured Side Cover (#19528), Body Seal (#19589), mirror-chrome V-prow Rear Protector (#19603), gold-bezel Handle Screw Cap (#19579), and outer drive bearing (#11018).' },
  { t: 'Drive Gear Assembly (21183)', v: [2.95, 1.25], p: ['gear', 'bearingGB'],
    d: 'Cold-forged Hagane Drive Gear Assembly (#21183, 6.2 : 1 XG) braced by twin oversized S-ARB bearings (#11018) inside the rigid Hagane gearbox.' },
  { t: 'Worm Shaft Oscillation & Pinion (19585 / 19731)', v: [2.6, 1.25], p: ['slider', 'rod', 'oscGear', 'shaft', 'pinion', 'bearingPR'],
    d: 'Main Shaft Assembly (#19527) driven by the helical Worm Shaft (#19585), 3-stage Idle Gears (#19732/#19584/#19609), Oscillating Pawl (#12459), twin Oscillating Guides (#19581), and Pinion Gear (#19731).' },
];

export const STELLA_STRIP_EX = {
  shaft: [12.0, 0, 0],
  bearingPR: [5.6, 0, 0],
  pinion: [8.4, 0, 0],
  gear: [0, 0, 4.2],
  slider: [-1.5, 0, -3.4],
  rod: [-1.7, 0, -4.0],
};

export const STELLA_DRAG_SHIFT = {
  wKey: -0.035,
  felt2: -0.05,
  wEar: -0.08,
  felt1: -0.10,
  wTop: -0.14,
  dragKnob: -0.14,
  dragSeal: -0.14,
};

// Three Red Tuna (Atlantic Bluefin Tuna / Thon Rouge) weight classes matched to 25 kgf Stella SW 14000XG:
export const STELLA_FISH = {
  tuna40: {
    name: 'Red tuna 40 kg',
    weightKg: 40,
    maxRuns: 2,
    diveDepthM: 28,
    circlePullKgf: 4.8,
    bursts: [
      [0.12, 1.5, 13.6],
      [1.95, 1.4, 15.2],
      [3.70, 1.2, 11.8],
      [5.20, 0.9, 8.2],
    ],
  },
  tuna80: {
    name: 'Red tuna 80 kg',
    weightKg: 80,
    maxRuns: 3,
    diveDepthM: 44,
    circlePullKgf: 7.4,
    bursts: [
      [0.12, 1.8, 17.8],
      [2.25, 1.65, 20.4],
      [4.25, 1.45, 16.5],
      [6.05, 1.1, 11.4],
    ],
  },
  tuna120: {
    name: 'Red tuna 120 kg',
    weightKg: 120,
    maxRuns: 3,
    diveDepthM: 60,
    circlePullKgf: 10.2,
    bursts: [
      [0.12, 2.0, 22.4],
      [2.45, 1.85, 24.8],
      [4.65, 1.65, 20.6],
      [6.65, 1.25, 14.8],
    ],
  },
};

Object.keys(STELLA_FISH).forEach((k) => {
  const f = STELLA_FISH[k];
  f.end = 0;
  f.peak = 0;
  f.bursts.forEach((b) => {
    f.end = Math.max(f.end, b[0] + b[1]);
    f.peak = Math.max(f.peak, b[2]);
  });
  f.end += 0.65;
});

function clampVal(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Helper: builds a twist-free superellipse flat-blade loft along a Y-Z curve (x = 0)
function buildFlatBladeShank(curve3, segs, radial, widthFn, thickFn) {
  const pos = [];
  const uvs = [];
  const idx = [];
  const pt = new T.Vector3();
  const tan = new T.Vector3();
  const uAxis = new T.Vector3(1, 0, 0);
  const vAxis = new T.Vector3();
  const pExp = 2 / 3.4;

  for (let a = 0; a <= segs; a++) {
    const t = a / segs;
    curve3.getPointAt(t, pt);
    curve3.getTangentAt(t, tan).normalize();
    vAxis.crossVectors(uAxis, tan).normalize();
    const w = widthFn(t);
    const h = thickFn(t);
    for (let b = 0; b <= radial; b++) {
      const th = (b / radial) * Math.PI * 2;
      const cs = Math.cos(th);
      const sn = Math.sin(th);
      const u = Math.sign(cs) * Math.pow(Math.abs(cs), pExp) * w;
      const v = Math.sign(sn) * Math.pow(Math.abs(sn), pExp) * h;
      pos.push(
        pt.x + uAxis.x * u + vAxis.x * v,
        pt.y + uAxis.y * u + vAxis.y * v,
        pt.z + uAxis.z * u + vAxis.z * v
      );
      uvs.push(b / radial, t);
    }
  }
  for (let a = 0; a < segs; a++) {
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

// Helper: builds a triaxial parametric lofted shell along Z from [z, rx, ry] stations (for plump Egg Knob 19661)
function buildTriaxialLoftZ(stations, radial = 72) {
  const pos = [];
  const uvs = [];
  const idx = [];
  const n = stations.length;
  for (let i = 0; i < n; i++) {
    const [z, rx, ry] = stations[i];
    const v = i / (n - 1);
    for (let j = 0; j <= radial; j++) {
      const th = (j / radial) * Math.PI * 2;
      pos.push(Math.cos(th) * rx, Math.sin(th) * ry, z);
      uvs.push(j / radial, v);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const p0 = i * (radial + 1) + j;
      const p1 = (i + 1) * (radial + 1) + j;
      idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return smooth(geo, 52);
}

// Helper: rounded stadium / pill 2D shape for recessed ID Plate (15848)
function stadiumShape(w, h, r) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw, hh);
  const s = new T.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  s.closePath();
  return s;
}

export function buildStellaSW14000XG(scene) {
  const {
    gx: GX,
    gy: GY,
    kb: KB,
    arm: ARM,
    handleRest: HANDLE_REST,
    stroke: STROKE,
    bodyR: BODY_R,
    bodyHalf: BODY_HALF,
    rx: RX,
    ry: RY,
    wireR: WIRE_R,
    rollerTilt: ROLLER_TILT,
    rollerRadius: ROLLER_RADIUS,
    dragTeeth: DRAG_TEETH,
  } = STELLA_SPEC;

  const INFO = {};
  const ORDER = [];
  const P = {};

  const root = new T.Group();
  root.scale.z = -1;
  scene.add(root);

  const ghostGroup = new T.Group();
  root.add(ghostGroup);

  function def(id, parent, o) {
    const g = new T.Group();
    if (o.at) g.position.fromArray(o.at);
    parent.add(g);
    const anchor = new T.Object3D();
    anchor.position.fromArray(o.pin || [0, 0, 0]);
    g.add(anchor);
    P[id] = {
      id,
      g,
      anchor,
      base: g.position.clone(),
      ex: new T.Vector3().fromArray(o.ex || [0, 0, 0]),
      internal: !!o.inside,
      shell: !!o.shell,
      meshes: [],
      materials: [],
    };
    INFO[id] = {
      name: o.n,
      group: o.g,
      text: o.t,
      facts: o.f || [],
      view: o.v || STELLA_GROUPS[o.g].view,
    };
    ORDER.push(id);
    return g;
  }

  const osc = new T.Group(); root.add(osc);
  const rotorSpin = new T.Group(); root.add(rotorSpin);
  const handleSpin = new T.Group(); handleSpin.position.set(GX, GY, 0); root.add(handleSpin);

  function uvFaceDiscX(r, seg) {
    const geo = new T.CircleGeometry(r, seg || 96);
    geo.rotateY(Math.PI / 2);
    return geo;
  }

  // Flip U ONLY (never V!) so +X (front/top of spool) aligns with canvas top y = 0 upright!
  // Slight rotateX(0.42) frames STELLA + sweeping diagonal gold blades cleanly on the Hero handle side
  // and 14000 / SHIMANO + blades cleanly on the Opposite screw-cap side!
  function stellaSpoolSkirtCyl(r, xStart, xEnd, seg) {
    const geo = new T.CylinderGeometry(r, r, xEnd - xStart, seg || 128, 1, true);
    geo.rotateZ(-Math.PI / 2);
    geo.rotateX(0.42);
    geo.translate((xStart + xEnd) / 2, 0, 0);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, 1 - uv.getX(i));
    }
    return geo;
  }

  /* =========================================================================
     1. DRAG KNOB (19521), X-TOUGH DRAG STACK & ELONGATED AR-C HEATSINK SPOOL (19668)
     True 1:1 19 Stella SW 14000XG axial proportions (~67.2 mm spool + HeatSink height vs 68.6 mm OD):
     - Stepped lower HeatSink collar (#19645): x = 3.56 .. 5.16 (16.0 mm tall — telescopes into rotor cup at -2.20 stroke)
     - Main piano-black skirt + diagonal gold blades: x = 5.16 .. 7.08 (19.2 mm tall)
     - Warm 24K gold arbor / braid winding bay: x = 7.10 .. 9.32 (22.2 mm official stroke width)
     - Mirror-chrome AR-C lip (#19729) + silver crown: x = 9.32 .. 10.28 (9.6 mm)
     - Waterproof Drag Knob (#19521) + protruding gold nose cone: x = 9.48 .. 11.08
     ========================================================================= */
  let g = def('dragKnob', osc, {
    n: 'Drag Knob Assembly', g: 'spool', ex: [22.0, 0, 0], pin: [10.8, 2.0, 0],
    t: 'Sculpted piano-black waterproof Drag Knob Assembly (#19521) with arched ergonomic T-bar grip bridge, anodized 24K gold center nose cap, and Drag Click (#19522). Dials up to 25 kgf of X-Tough Drag.',
    f: [['Part No.', '19521 (10DVR)'], ['Max drag', '25 kgf (55 lbs)'], ['System', 'X-Tough Drag']],
  });
  // Recessed dark waterproof body & well floor
  mesh(g, latheX([
    [9.48, 0.28], [9.48, 1.88], [9.98, 1.96], [10.14, 2.08],
    [10.22, 2.08], [10.32, 1.98], [10.42, 1.78], [10.44, 1.24], [10.40, 0],
  ], 96), MAT.stellaBlack());
  // Thin anodized gold seam ring at drag-well opening
  mesh(g, torusX(2.07, 0.032, 10.20), MAT.stellaGold());
  // Radial-brushed dark center face disc (clean SW-C look, no yellow text)
  mesh(g, uvFaceDiscX(1.74, 96), new T.MeshPhysicalMaterial({
    map: makeStellaDragMedallionTex(),
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.55,
    side: T.DoubleSide,
  }), [10.43, 0, 0]);
  // Raised arched piano-black T-bar grip bridge across Y (Photo 1 & 3 silhouette)
  const bridgeShape = splineShape([
    [10.20, -1.96], [10.54, -1.56], [10.68, -0.96], [10.70, 0.00],
    [10.68,  0.96], [10.54,  1.56], [10.20,  1.96],
    [10.14,  1.45], [10.32,  0.72], [10.36,  0.00], [10.32, -0.72], [10.14, -1.45],
  ]);
  mesh(g, extrude(bridgeShape, 0.62, 0.08, 48), MAT.stellaBlack());
  // Protruding unbroken 24K anodized gold center nose cone proud of the bridge apex (Photo 1!)
  mesh(g, latheX([
    [10.66, 0.44], [10.84, 0.43], [10.95, 0.34], [11.04, 0.18], [11.08, 0.00],
  ], 64), MAT.stellaGold());

  g = def('dragSeal', osc, {
    n: 'Waterproof Sheet & O-Ring', g: 'spool', inside: true, ex: [19.4, 0, 0], pin: [9.42, 1.86, 0],
    t: 'Drag knob Waterproof Sheet (#12481) and O-Ring (#19673) sealing the upper X-Tough drag chamber from breaking saltwater spray.',
    f: [['Part No.', '12481 / 19673']],
  });
  mesh(g, ring('x', 9.38, 1.44, 1.88, 0.13, 80), MAT.rubber());

  g = def('clip', osc, {
    n: 'Drag Retainer Ring', g: 'spool', inside: true, ex: [17.6, 0, 0], pin: [9.30, 1.78, 0],
    t: 'Spring-steel Retainer (#10299) seated inside the spool groove to lock the upper X-Tough washers when removing the drag knob.',
    f: [['Part No.', '10299 (10B6K)']],
  });
  mesh(g, torusX(1.80, 0.05, 9.28), MAT.steel());

  const wR = 1.74;
  g = def('wTop', osc, {
    n: 'Key Washer (15769)', g: 'spool', inside: true, ex: [16.2, 0, 0], pin: [9.14, wR, 0],
    t: 'Upper stainless Key Washer (#15769) engaging the main shaft flats to transmit Drag Knob clamping force evenly.',
    f: [['Part No.', '15769 (10BC5)']],
  });
  mesh(g, ring('x', 9.08, 0.44, wR, 0.13, 80), MAT.steel());

  g = def('felt1', osc, {
    n: 'Drag Washer A (15770)', g: 'spool', inside: true, ex: [15.0, 0, 0], pin: [8.90, wR, 0],
    t: 'High-heat carbon-weave Drag Washer A (#15770) providing smooth initial startup even at 15–25 kgf offshore tuna drag settings.',
    f: [['Part No.', '15770 (10344)']],
  });
  mesh(g, ring('x', 8.84, 0.48, wR - 0.03, 0.18, 80), MAT.stellaCarbon());

  g = def('wEar', osc, {
    n: 'Drag Disk A & B (15772 / 19640)', g: 'spool', inside: true, ex: [13.8, 0, 0], pin: [8.64, wR, 0],
    t: 'Dual-sided stainless Drag Disks (#15772 / #19640) coupled to the Spool Shell and HeatSink, shearing against carbon washers on both faces.',
    f: [['Part No.', '15772 / 19640']],
  });
  mesh(g, ring('x', 8.58, 0.44, wR, 0.15, 80), MAT.steel());
  mesh(g, new T.BoxGeometry(0.15, 0.30, 0.24), MAT.steel(), [8.65, wR + 0.08, 0]);
  mesh(g, new T.BoxGeometry(0.15, 0.30, 0.24), MAT.steel(), [8.65, -(wR + 0.08), 0]);

  g = def('felt2', osc, {
    n: 'Drag Washer B (15771)', g: 'spool', inside: true, ex: [12.5, 0, 0], pin: [8.38, wR, 0],
    t: 'Lower high-density carbon Drag Washer B (#15771) mounted beneath the spool hub in Shimano’s opposing X-Tough Drag architecture.',
    f: [['Part No.', '15771 (10C19)']],
  });
  mesh(g, ring('x', 8.32, 0.48, wR - 0.03, 0.18, 80), MAT.stellaCarbon());

  g = def('wKey', osc, {
    n: 'Drag Cover & Bearing Bushing (19544)', g: 'spool', inside: true, ex: [11.3, 0, 0], pin: [8.12, wR, 0],
    t: 'Lower Drag Cover (#19544) and Bearing Bushing (#15773) enclosing the underside X-Tough carbon stack directly above the HeatSink.',
    f: [['Part No.', '19544 / 15773']],
  });
  mesh(g, ring('x', 8.06, 0.44, wR, 0.15, 80), MAT.steel());

  g = def('felt3', osc, {
    n: 'Drag Washer C (19641)', g: 'spool', inside: true, ex: [10.1, 0, 0], pin: [7.86, wR, 0],
    t: 'Bottom carbon-weave Drag Washer C (#19641) mated against the HeatSink panel (#19645) to cut thermal drag loss by up to 30% on long tuna runs.',
    f: [['Part No.', '19641 (1016A)']],
  });
  mesh(g, ring('x', 7.80, 0.48, wR - 0.03, 0.18, 80), MAT.stellaCarbon());

  // Cold-Forged 14000XG AR-C Spool Assembly (19668) + Tall HeatSink (19645) — True 1:1 Proportions!
  g = def('spool', osc, {
    n: 'Spool Assembly & HeatSink (19668)', g: 'spool', shell: true, ex: [8.4, 0, 0], pin: [7.60, 3.58, 0],
    t: 'Cold-forged 14000XG Spool Shell (#19728) with mirror-chrome AR-C Spool Ring (#19729), 22 mm warm anodized 24K gold arbor, tall 19 mm piano-black diagonal-blade skirt, and 16 mm stepped lower HeatSink Drag collar (#19645).',
    f: [
      ['Part No.', '19668 / 19645'],
      ['Spool OD × Stroke', '68.6 mm × 22 mm'],
      ['Capacity (PE 6)', '300 m'],
      ['Retrieve / turn', '134 cm (6.2 : 1)'],
    ],
  });
  // A. Warm 24K anodized gold inner arbor (22.2 mm wide: x = 7.10..9.32), flared fillets & inner hub
  mesh(g, latheX([
    [5.18, 3.22], [6.80, 3.22], [6.96, 3.30], [7.06, 3.44],
    [7.10, 3.50], [7.12, 3.20], [7.12, 2.52], [7.16, 2.34], [7.24, 2.26],
    [7.34, 2.25], [9.06, 2.25],
    [9.18, 2.27], [9.26, 2.38], [9.31, 2.66], [9.33, 3.26], [9.36, 3.44],
    [9.36, 3.18], [9.44, 1.92], [7.62, 1.92], [7.62, 0.86], [5.48, 0.86],
    [5.48, 3.06], [5.18, 3.06], [5.18, 3.22],
  ], 128), MAT.stellaArborGold());

  // B. Mirror-chrome outer AR-C casting lip band (#19729 — Photos 1, 3, 4, 5!)
  mesh(g, latheX([
    [9.32, 3.40], [9.38, 3.53], [9.52, 3.58], [9.72, 3.585],
    [9.82, 3.55], [9.85, 3.48], [9.75, 3.44], [9.38, 3.36], [9.32, 3.40],
  ], 128), MAT.stellaChrome());

  // C. Brushed satin-silver conical upper crown leading into drag knob well
  mesh(g, latheX([
    [9.80, 3.54], [9.90, 3.38], [10.08, 2.94], [10.22, 2.46],
    [10.28, 2.26], [10.18, 2.18], [9.96, 2.14], [9.52, 2.14], [9.44, 3.14], [9.80, 3.54],
  ], 128), MAT.silver());

  // D. Champagne-gold inner drag-well rim bezel
  mesh(g, latheX([
    [10.18, 2.12], [10.26, 2.24], [10.29, 2.28], [10.24, 2.32], [10.16, 2.18], [10.18, 2.12],
  ], 96), MAT.stellaGold());

  // E. Tall 19.2 mm main piano-gloss black spool skirt (x = 5.16..7.08) + sweeping diagonal gold blades & STELLA / 14000
  mesh(g, latheX([
    [5.16, 3.20], [5.18, 3.50], [5.22, 3.545], [7.04, 3.545], [7.08, 3.50], [7.08, 3.34], [5.16, 3.20],
  ], 128), MAT.stellaBlack());
  mesh(g, stellaSpoolSkirtCyl(3.556, 5.20, 7.04, 128), new T.MeshPhysicalMaterial({
    map: makeStellaSpoolSkirtTex(),
    metalness: 0.72,
    roughness: 0.19,
    clearcoat: 0.78,
    clearcoatRoughness: 0.10,
    side: T.DoubleSide,
  }));
  // Prominent machined champagne-gold upper & lower skirt bevel rings
  mesh(g, latheX([
    [7.00, 3.55], [7.05, 3.566], [7.12, 3.51], [7.14, 3.38], [7.10, 3.32], [7.00, 3.48], [7.00, 3.55],
  ], 128), MAT.stellaGold());
  mesh(g, latheX([
    [5.14, 3.49], [5.18, 3.562], [5.25, 3.562], [5.25, 3.44], [5.14, 3.42], [5.14, 3.49],
  ], 128), MAT.stellaGold());

  // F. Tall 16.0 mm Stepped Lower HeatSink Skirt Collar (#19645, x = 3.56..5.16, r = 3.20)
  // Fully visible above rotor cup at rest (x = 3.58) and telescopes cleanly inside rotor cup at full -2.20 stroke!
  mesh(g, latheX([
    [3.56, 3.04], [3.58, 3.18], [3.68, 3.20], [5.04, 3.20], [5.12, 3.28], [5.16, 3.48],
    [5.16, 2.98], [3.56, 2.98], [3.56, 3.04],
  ], 128), MAT.stellaBlack());
  mesh(g, stellaSpoolSkirtCyl(3.210, 3.62, 5.12, 128), new T.MeshPhysicalMaterial({
    map: makeStellaLowerSkirtTex(),
    metalness: 0.80,
    roughness: 0.24,
    clearcoat: 0.58,
    side: T.DoubleSide,
  }));
  // Subtle machined silver bottom rim on the lower HeatSink collar
  mesh(g, torusX(3.16, 0.032, 3.60), MAT.stellaHeatSink());
  // Internal tall brushed-aluminum HeatSink (#19645) radial dissipation drum & 16 cooling fins
  mesh(g, ring('x', 4.10, 1.88, 2.94, 0.72, 96), MAT.stellaHeatSink());
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    mesh(g, new T.BoxGeometry(0.92, 0.14, 0.46), MAT.stellaHeatSink(), [4.46, Math.cos(a) * 2.42, Math.sin(a) * 2.42]);
  }

  g = def('spoolBearing', osc, {
    n: 'Spool Support & S-ARB Bearings (15780)', g: 'spool', inside: true, at: [5.78, 0, 0], ex: [6.8, 0, 0], pin: [0, 0.82, 0],
    t: 'Rigid Spool Support (#15780) riding on dual waterproof S-ARB bearings (#10308 / #12482 / #19648) so the spool turns wobble-free under 25 kgf drag.',
    f: [['Part No.', '15780 / 10308 / 12482']],
  });
  bearing(g, 'x', 0.80, 0.42, 0.32);
  mesh(g, ring('x', -0.34, 0.31, 0.50, 0.72, 48), MAT.steel());

  // 12. Drag Click Ratchet (#15777, on osc): base x = 5.18..5.36 -> at full -2.20 stroke sits at x = 2.98..3.16 (+5.0 mm clear of #14/#15!)
  g = def('click', osc, {
    n: 'Drag Click Ratchet (15777)', g: 'spool', inside: true, ex: [5.6, 0, 0], pin: [5.27, 1.02, 0],
    t: '24-tooth stainless Drag Click Ratchet (#15777) paired with Drag Click Assembly (#19522) producing the crisp metallic Stella SW scream. Oscillates cleanly ahead of the Rotor Nut across the full 22 mm stroke.',
    f: [['Part No.', '15777 (109ZQ)'], ['OD', '20.6 mm']],
  });
  mesh(g, ring('x', 5.18, 0.315, 0.95, 0.16, 96), MAT.stellaGold());
  for (let i = 0; i < DRAG_TEETH; i++) {
    const a = (i / DRAG_TEETH) * Math.PI * 2;
    mesh(g, new T.BoxGeometry(0.16, 0.11, 0.095), MAT.steel(), [5.26, Math.cos(a) * 1.00, Math.sin(a) * 1.00], [a, 0, 0]);
  }

  // 13. Spool Washers (#19753 + #15783 Spacer, on osc): base x = 4.92..5.10 -> at full -2.20 stroke sits at x = 2.72..2.90 (+2.4 mm clear of #14/#15!)
  g = def('shims', osc, {
    n: 'Spool Washers (19753)', g: 'spool', inside: true, ex: [4.6, 0, 0], pin: [5.00, 0.58, 0],
    t: 'Precision Spool Washers (#19753) and Spacer (#15783) seated snugly on the 6 mm main shaft behind the click ratchet to tune PE 6 line-lay taper.',
    f: [['Part No.', '19753 / 15783'], ['Shaft Fit', 'Ø 6.2 × 11.2 mm']],
  });
  mesh(g, ring('x', 4.92, 0.31, 0.56, 0.06, 64), MAT.silver());
  mesh(g, ring('x', 5.01, 0.31, 0.56, 0.07, 64), MAT.stellaDeepGold());

  /* =========================================================================
     2. HIGH-RIGIDITY SW ROTOR (19649), CHROME GUARDS & KINEMATIC BAIL (19634)
     ========================================================================= */
  // 14. Rotor Nut Bearing Retainer (#19573 + #19560, FIXED on rotorSpin): x = 2.34..2.48, compact Ø 13.6 mm hugging 6 mm main shaft!
  g = def('nutLock', rotorSpin, {
    n: 'Rotor Nut Bearing Retainer (19573)', g: 'rotor', inside: true, ex: [6.4, 0, 0], pin: [2.42, 0.70, 0],
    t: 'Waterproof Bearing Retainer (#19573) and Bearing Water Proof (#19560) bolted flush onto the Rotor Nut (#19655) with 3 stainless screws (#8144) to seal the pinion throat.',
    f: [['Part No.', '19573 / 19560 / 8144'], ['OD', '13.6 mm']],
  });
  mesh(g, ring('x', 2.34, 0.325, 0.68, 0.14, 48), MAT.stellaGold());
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    mesh(g, cylX(0.065, 2.44, 2.50, 16), MAT.chrome(), [0, Math.cos(a) * 0.54, Math.sin(a) * 0.54]);
  }

  // 15. Rotor Nut (#19655 + #10463 S-ARB Bearing, FIXED on rotorSpin): x = 1.86..2.34, compact 14.4 mm hex seated deep inside rotor hub!
  g = def('nut', rotorSpin, {
    n: 'Rotor Nut (19655)', g: 'rotor', inside: true, ex: [5.4, 0, 0], pin: [2.10, 0.74, 0],
    t: 'Compact hex Rotor Nut (#19655) seated deep inside the SW Rotor cup, housing an internal S-ARB shaft-support bearing (#10463) so the 6 mm main shaft slides friction-free without touching the pinion.',
    f: [['Part No.', '19655 / 10463'], ['Hex Size', '14.4 mm']],
  });
  mesh(g, cylX(0.72, 1.86, 2.34, 6), MAT.stellaDeepGold());
  const nutB = new T.Group();
  nutB.position.set(2.14, 0, 0);
  g.add(nutB);
  bearing(nutB, 'x', 0.54, 0.32, 0.315);

  // Solid, elongated angular bevelled U-shaped SW Rotor (19649) + mirror-chrome Rotor Guards A/B (19665/19666)!
  g = def('rotor', rotorSpin, {
    n: 'SW Rotor & Chrome Guards (19649)', g: 'rotor', shell: true, ex: [3.6, 0, 0], pin: [4.65, 4.50, 0],
    t: 'High-rigidity liquid-gunmetal aluminum SW Rotor (#19649) with deep telescoping cup, elongated bevelled U-arms, Rotor Brim (#19660), and mirror-chrome armored Rotor Guards A & B (#19665 / #19666).',
    f: [['Part No.', '19649 / 19665 / 19666']],
  });
  // Deep telescoping angular rotor base cup (floor at x = 1.28 clears HeatSink collar down to 1.36 at full -2.20 back-stroke; rim at x = 3.58 meets HeatSink at rest!)
  mesh(g, latheX([
    [1.28, 1.12], [1.28, 3.58], [1.78, 3.98], [2.45, 4.06], [3.50, 4.04], [3.58, 3.92],
    [3.58, 3.68], [2.42, 3.68], [1.68, 3.52], [1.68, 1.56], [1.86, 1.56], [1.86, 0.72],
    [1.46, 0.72], [1.46, 1.12], [1.28, 1.12],
  ], 96), MAT.stellaGunmetal());
  // Recessed champagne-gold Rotor Brim (#19660) + front chrome X-Protect trim edge at x = 3.58
  mesh(g, torusX(3.84, 0.048, 3.58), MAT.stellaGold());
  mesh(g, torusX(3.96, 0.042, 3.50), MAT.stellaChrome());

  // Twin elongated solid bevelled aluminum U-arms reaching RX = 7.12 + mirror-chrome Rotor Guards A/B!
  const armShape = splineShape([
    [1.64, 3.56], [2.22, 4.24], [2.80, 4.48], [4.60, 4.58], [6.40, 4.52],
    [7.18, 4.42], [7.16, 4.06], [6.25, 3.90], [4.40, 3.86], [2.75, 3.84], [1.98, 3.56],
  ]);
  const guardPlateShape = splineShape([
    [2.78, 4.44], [3.15, 4.62], [4.85, 4.70], [6.48, 4.64], [6.88, 4.50],
    [6.45, 4.46], [4.80, 4.52], [3.08, 4.42],
  ]);
  [1, -1].forEach((side) => {
    const rot = side > 0 ? [0, 0, 0] : [Math.PI, 0, 0];
    mesh(g, extrude(armShape, 1.18, 0.16, 48), MAT.stellaGunmetal(), [0, 0, 0], rot);
    // Elongated mirror-chrome wrap-around Rotor Guard A/B (#19665 / #19666)
    mesh(g, extrude(guardPlateShape, 0.86, 0.08, 42), MAT.stellaChrome(), [0, 0, 0], rot);
    // Warm gold inner lip reflection strip tucked beside the taller spool skirt (Photo 1)
    mesh(g, new T.BoxGeometry(2.05, 0.08, 0.72), MAT.stellaGold(), [5.85, side * 3.87, 0]);
    // Recessed stainless Rotor Guard screws (#18570)
    mesh(g, new T.CylinderGeometry(0.09, 0.09, 0.10, 20), MAT.chrome(), [3.35, side * 4.62, 0]);
    mesh(g, new T.CylinderGeometry(0.08, 0.08, 0.10, 20), MAT.chrome(), [6.25, side * 4.60, 0]);
  });

  g = def('friction', root, {
    n: 'Friction Ring (19578)', g: 'rotor', inside: true, ex: [2.1, 0, 0], pin: [1.34, 2.20, 0],
    t: 'Elastomeric Friction Ring (#19578) braking the rotor when the bail is open so heavy topwater poppers never snap the bail shut mid-cast.',
    f: [['Part No.', '19578 (1014J)']],
  });
  mesh(g, ring('x', 1.24, 1.88, 2.22, 0.18, 72), MAT.rubber());

  // Kinematically exact bail pivot (RX, 0, 0) + bailArm (-RX, 0, 0) so BAIL_OPEN (-2.92) swings cleanly OVER the AR-C lip!
  const bailPivot = new T.Group();
  bailPivot.position.set(RX, 0, 0);
  rotorSpin.add(bailPivot);
  const bailArm = new T.Group();
  bailArm.position.set(-RX, 0, 0);
  bailPivot.add(bailArm);

  // Sculpted Mirror-Chrome Bail Arm Fairing (#19651) with signature teardrop screw pocket (Photo 1 & 3)!
  g = def('lever', bailArm, {
    n: 'Bail Arm & Fairing (19651)', g: 'rotor', ex: [4.8, 1.8, 0], pin: [RX, RY + 0.44, -0.22],
    t: 'Forged mirror-chrome Bail Arm (#19651) with aerodynamic roller hood and signature recessed teardrop screw pocket.',
    f: [['Part No.', '19651 / 19653']],
  });
  // Sculpted chrome pivot hood capping the +RY rotor tip
  mesh(g, latheY(curve([
    [RY - 0.08, 0.34], [RY + 0.06, 0.44], [RY + 0.22, 0.43], [RY + 0.36, 0.34], [RY + 0.42, 0.00],
  ], 28), 64), MAT.stellaChrome(), [RX, 0, 0]);
  // Signature recessed dark-framed teardrop pocket on outer cheek (Photo 3!)
  mesh(g, new T.CylinderGeometry(0.24, 0.26, 0.06, 32), MAT.stellaChrome(), [RX, RY + 0.39, -0.02]);
  mesh(g, new T.CylinderGeometry(0.18, 0.18, 0.05, 32), MAT.stellaAccent(), [RX, RY + 0.405, -0.02]);
  // Swept mirror-chrome bail arm neck curving cleanly into the outer roller shroud
  const bailNeck = new T.CatmullRomCurve3([
    new T.Vector3(RX + 0.02, RY + 0.28, -0.10),
    new T.Vector3(RX + 0.10, RY + 0.24, -0.36),
    new T.Vector3(RX + 0.06, RY + 0.08, -0.56),
    new T.Vector3(RX + 0.02, RY - 0.02, -0.66),
  ], false, 'centripetal');
  mesh(g, taperTube(bailNeck, 44, 24, 0.27, 0.32), MAT.stellaChrome());

  g = def('leverScrew', rotorSpin, {
    n: 'Bail Arm Screw (8227)', g: 'rotor', ex: [5.2, 2.4, 0], pin: [RX, RY + 0.50, 0],
    t: 'Stainless Bail Arm pivot screw (#8227) seated inside the chrome teardrop pocket.',
    f: [['Part No.', '8227 (10CYT)']],
  });
  mesh(g, new T.CylinderGeometry(0.13, 0.13, 0.07, 28), MAT.chrome(), [RX, RY + 0.42, 0]);
  mesh(g, new T.CylinderGeometry(0.06, 0.06, 0.42, 16), MAT.steel(), [RX, RY + 0.18, 0]);

  // Line Roller assembly on bailArm at [RX, RY, 0] with rotation.x = ROLLER_TILT (axis strictly along local Z!)
  g = def('collarA', bailArm, {
    n: 'Line Roller Seal & Plate (19562 / 19656)', g: 'rotor', inside: true, at: [RX, RY, 0], ex: [5.9, 2.0, 0.45], pin: [0, 0.26, 0.34],
    t: 'Mirror-chrome Line Roller Plate (#19656) and X-Protect Line Roller Seal (#19562) blocking saltwater intrusion on the inner roller face.',
    f: [['Part No.', '19562 / 19656']],
  });
  mesh(g, latheZ(curve([[0.25, 0.14], [0.27, 0.38], [0.34, 0.42], [0.42, 0.36], [0.44, 0.14]], 28), 64), MAT.stellaChrome());
  mesh(g, ring('z', 0.22, 0.14, 0.30, 0.04, 36), MAT.rubber());
  g.rotation.x = ROLLER_TILT;

  g = def('rollerBearing', bailArm, {
    n: 'Line Roller S-ARB Bearings (7915)', g: 'rotor', inside: true, at: [RX, RY, 0], ex: [6.4, 2.2, -0.45], pin: [0, 0.24, 0],
    t: 'Twin shielded S-ARB Ball Bearings (#7915) inside the DLC line roller minimizing PE 6 twist under 25 kgf bluefin tension.',
    f: [['Part No.', '7915 (2× S-ARB)']],
  });
  [-0.105, 0.105].forEach((z) => {
    const rb = new T.Group();
    rb.position.z = z;
    g.add(rb);
    bearing(rb, 'z', 0.19, 0.14);
  });
  mesh(g, cylZ(0.065, -0.24, 0.24, 24), MAT.steel());
  g.rotation.x = ROLLER_TILT;

  g = def('roller', bailArm, {
    n: 'Titanium-DLC Line Roller (19652)', g: 'rotor', at: [RX, RY, 0], ex: [6.0, 2.0, 0], pin: [0, 0.34, 0],
    t: 'Dark Titanium-DLC coated X-Protect Line Roller (#19652) engineered for 134 cm/turn high-speed popper retrieves.',
    f: [['Part No.', '19652 / 15798'], ['Coating', 'Dark Titanium-DLC']],
  });
  g.rotation.x = ROLLER_TILT;
  const rollerSpin = new T.Group();
  g.add(rollerSpin);
  mesh(rollerSpin, latheZ(curve([
    [-0.24, 0.35], [-0.20, 0.38], [-0.13, 0.34], [-0.07, 0.28], [0.0, ROLLER_RADIUS],
    [0.07, 0.28], [0.13, 0.34], [0.20, 0.38], [0.24, 0.35],
  ], 56), 64), MAT.stellaDlc());
  // Subtle chrome timing mark so roller spin is clearly visible while reeling
  mesh(rollerSpin, new T.BoxGeometry(0.04, 0.12, 0.05), MAT.stellaChrome(), [0, 0.32, 0.18]);

  g = def('collarB', bailArm, {
    n: 'Outer Chrome Roller Shroud (19559 / 15798)', g: 'rotor', at: [RX, RY, 0], ex: [5.9, 2.0, -0.65], pin: [0, 0.28, -0.45],
    t: 'Sculpted mirror-chrome Line Roller Support shroud (#15798 / #19559) seamlessly merging the bail arm and one-piece titanium bail wire.',
    f: [['Part No.', '19559 / 15798']],
  });
  mesh(g, latheZ(curve([
    [-0.25, 0.14], [-0.25, 0.42], [-0.42, 0.48], [-0.58, 0.44], [-0.70, 0.30], [-0.78, 0.12], [-0.80, 0],
  ], 36), 64), MAT.stellaChrome());
  g.rotation.x = ROLLER_TILT;

  // Opposite-Arm Mirror-Chrome Bail Hold Support Guard (#19654 — Photo 4 & 5!)
  g = def('holder', bailArm, {
    n: 'Bail Hold Support Guard (19654)', g: 'rotor', ex: [4.8, -1.6, 0], pin: [RX, -RY - 0.38, 0],
    t: 'Sculpted mirror-chrome Bail Hold Support Guard (#19654) on the opposite rotor arm with circular machined bezel receiving the one-piece titanium bail wire.',
    f: [['Part No.', '19654 (1010V)']],
  });
  mesh(g, latheY(curve([
    [-RY + 0.08, 0.32], [-RY - 0.06, 0.44], [-RY - 0.22, 0.43], [-RY - 0.35, 0.36], [-RY - 0.40, 0.00],
  ], 28), 64), MAT.stellaChrome(), [RX, 0, 0]);
  // Signature circular machined bezel detail on outer cheek (Photo 5!)
  mesh(g, new T.CylinderGeometry(0.32, 0.34, 0.08, 36), MAT.stellaChrome(), [RX, -RY - 0.36, 0]);
  mesh(g, new T.CylinderGeometry(0.21, 0.21, 0.06, 32), MAT.stellaAccent(), [RX, -RY - 0.38, 0]);
  // Wire socket boss pointing into -Z
  mesh(g, cylZ(0.22, -0.32, 0.05, 28), MAT.stellaChrome(), [RX + 0.06, -RY, 0]);

  g = def('holderScrew', rotorSpin, {
    n: 'Bail Hold Pivot Screw (19712)', g: 'rotor', ex: [5.2, -2.2, 0], pin: [RX - 0.12, -RY - 0.46, 0],
    t: 'Stainless Bail Hold pivot screw (#19712) seated coaxially with the bail arm hinge.',
    f: [['Part No.', '19712 (10DN7)']],
  });
  mesh(g, new T.CylinderGeometry(0.13, 0.13, 0.07, 28), MAT.chrome(), [RX, -RY - 0.40, 0]);
  mesh(g, new T.CylinderGeometry(0.06, 0.06, 0.40, 16), MAT.steel(), [RX, -RY - 0.16, 0]);

  // Seamless One-Piece Mirror-Chrome Bail Wire (#19634) arching into -Z right in front of the silver AR-C lip!
  g = def('wire', bailArm, {
    n: 'One-Piece Bail Assembly (19634)', g: 'rotor', ex: [5.8, 0.5, -1.8], pin: [9.00, 0, -WIRE_R],
    t: 'Seamless one-piece cold-forged mirror-chrome titanium Bail Assembly (#19634) sweeping in front of the AR-C lip and opening cleanly overhead for long popper casts.',
    f: [['Part No.', '19634 (10S3X)']],
  });
  const wirePts = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const t = u * Math.PI;
    const blend = Math.pow(1 - u, 3);
    const archX = RX + 0.06 + Math.pow(Math.sin(t), 1.15) * 1.88 - 0.04 * blend;
    const archY = Math.cos(t) * RY + 0.16 * blend + Math.sin(t) * 0.18 * Math.cos(t);
    const archZ = -0.58 * blend - 0.18 * Math.pow(u, 3) - Math.pow(Math.sin(t), 0.92) * (WIRE_R - 0.10);
    wirePts.push(new T.Vector3(archX, archY, archZ));
  }
  const wireCurve = new T.CatmullRomCurve3(wirePts, false, 'centripetal');
  mesh(g, taperTube(wireCurve, 128, 20, 0.148, 0.122), MAT.stellaChrome());

  // Helical Bail Compression Spring (#19568) inside elongated lower rotor arm
  g = def('spring', rotorSpin, {
    n: 'Bail Spring (19568)', g: 'rotor', inside: true, ex: [3.8, -1.5, 0], pin: [4.75, -4.20, 0],
    t: 'High-tension helical Bail Spring (#19568) and Bail Spring Guides (#19569 / #19558) delivering crisp open/close detent.',
    f: [['Part No.', '19568 / 19569 / 19558']],
  });
  const coilPts = [];
  for (let i = 0; i <= 72; i++) {
    const u = i / 72;
    const th = u * Math.PI * 2 * 11;
    coilPts.push(new T.Vector3(3.15 + u * 3.15, -4.20 + Math.cos(th) * 0.14, Math.sin(th) * 0.14));
  }
  mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(coilPts), 96, 0.032, 10, false), MAT.steel());

  /* =========================================================================
     3. SCULPTED HAGANE BODY (19670), MIRROR-CHROME REAR PROTECTOR (19603)
        & GOLD-BEZEL HANDLE SCREW CAP (19579)
     ========================================================================= */
  g = def('frontPlate', root, {
    n: 'Clutch Water Proof Cover (19612)', g: 'body', inside: true, ex: [2.5, 0, 0], pin: [1.30, 1.28, 0],
    t: 'X-Protect Clutch Water Proof Cover (#19612) and Roller Clutch Waterproof Assembly (#19533) sealing the front body throat.',
    f: [['Part No.', '19612 / 19533']],
  });
  mesh(g, ring('x', 1.18, 0.74, 1.36, 0.21, 64), MAT.stellaGold());

  g = def('clutch', root, {
    n: 'Roller Clutch Assembly (19532)', g: 'body', inside: true, ex: [1.7, 0, 0], pin: [0.78, 1.18, 0],
    t: 'Zero-backplay one-way Roller Clutch Assembly (#19532) with O-Rings (#19539 / #19540) locking instantly on tuna topwater strikes.',
    f: [['Part No.', '19532 (10DUZ)']],
  });
  mesh(g, ring('x', 0.42, 0.64, 1.22, 0.68, 64), MAT.steel());

  g = def('sleeve', root, {
    n: 'Roller Clutch Inner (19607)', g: 'body', inside: true, ex: [1.9, 0, 0], pin: [0.78, 0.64, 0],
    t: 'Hardened precision Roller Clutch Inner (#19607) sleeve transmitting rotor torque into the anti-reverse rollers.',
    f: [['Part No.', '19607 (1014F)']],
  });
  mesh(g, ring('x', 0.45, 0.49, 0.64, 0.64, 48), MAT.chrome());

  g = def('bearingPF', root, {
    n: 'Pinion Front S-ARB Bearing (14101)', g: 'body', inside: true, at: [0.14, 0, 0], ex: [1.15, 0, 0], pin: [0, 0.98, 0],
    t: 'Oversized X-Ship front pinion S-ARB bearing (#14101) maintaining exact gear alignment under 25 kgf loads.',
    f: [['Part No.', '14101 (104PW)']],
  });
  bearing(g, 'x', 0.98, 0.48);

  g = def('bearingPR', root, {
    n: 'Pinion Rear S-ARB Bearing (13188)', g: 'body', inside: true, at: [-1.38, 0, 0], ex: [-1.7, 0, 0], pin: [0, 0.86, 0],
    t: 'Rear X-Ship pinion S-ARB bearing (#13188) bracing the tail end of the Pinion Gear (#19731).',
    f: [['Part No.', '13188 (10BGD)']],
  });
  bearing(g, 'x', 0.86, 0.44);

  // Sculpted Liquid-Gunmetal V-Tapered Hagane Body (#19670) + S-Blade Stem + Saddle-Curved Foot (Photos 1, 2, 4)!
  g = def('body', root, {
    n: 'Hagane Body Assembly (19670)', g: 'body', shell: true, ex: [0, 0, 0], pin: [-2.6, 2.0, 0],
    t: 'Sculpted cold-forged aluminum Body Assembly (#19670) in liquid-gloss dark gunmetal with V-tapered lower chassis, arched S-blade stem, and IPX8 X-Shield sealing.',
    f: [['Part No.', '19670 (10SLX)'], ['Reel weight', '675 g'], ['Sealing', 'IPX8 X-Shield / X-Protect']],
  });
  // A. Sculpted teardrop Hagane chassis with V-tapered lower belly & tail
  const bodyProfile = splineShape([
    [ 0.92,  1.42], [-0.45,  2.15], [-1.55,  3.48], [-2.85,  3.32],
    [-4.05,  2.18], [-4.72,  0.85], [-5.02, -0.82], [-4.10, -1.96],
    [-2.55, -2.02], [-0.85, -1.68], [ 0.68, -1.48], [ 1.02, -0.35],
  ]);
  const bodyGeo = extrude(bodyProfile, 2.24, 0.42, 52);
  (function applyBodyTaper(geo) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const tRear = clampVal((-2.6 - x) / 2.5, 0, 1);
      const tBelly = clampVal((-0.2 - y) / 2.0, 0, 1);
      pos.setZ(i, z * (1.0 - 0.24 * tRear * tRear - 0.16 * tBelly * tBelly));
    }
    smooth(geo, 52);
  })(bodyGeo);
  mesh(g, bodyGeo, MAT.stellaGunmetal());

  // B. Blended forged gearbox cheek dome
  mesh(g, latheZ([
    [-1.56, 0.72], [-1.56, 1.85], [-1.44, 2.28], [-1.18, 2.52], [-0.82, 2.58],
    [ 0.82, 2.58], [ 1.18, 2.52], [ 1.38, 2.30], [ 1.46, 1.90], [ 1.46, 0.72],
  ], 96), MAT.stellaGunmetal(), [GX, GY, 0]);

  // C. Tapered front pinion throat + chrome flange collar
  mesh(g, latheX([
    [-1.20, 1.56], [0.25, 1.48], [1.18, 1.40], [1.38, 1.34],
    [ 1.44, 1.24], [1.44, 0.80], [-1.20, 0.80],
  ], 72), MAT.stellaGunmetal());
  mesh(g, torusX(1.37, 0.042, 1.36), MAT.stellaChrome());

  // D. Opposite (-Z) screw-cap boss
  mesh(g, latheZ([
    [-1.34, 1.08], [-1.48, 0.96], [-1.64, 0.89], [-1.66, 0.84], [-1.66, 0.56],
  ], 64), MAT.stellaGunmetal(), [GX, GY, 0]);

  // E. Swept arched S-blade stem with raised dorsal specular spine (Photos 1 & 2)
  const stemPts = [
    [-2.30,  2.40, 1.16],
    [-1.52,  3.68, 0.82],
    [-0.62,  5.18, 0.54],
    [ 0.08,  6.78, 0.40],
    [ 0.44,  8.38, 0.37],
    [ 0.56,  9.72, 0.48],
    [ 0.62, 10.64, 0.92],
  ];
  mesh(g, extrude(ribbon(stemPts), 0.44, 0.22, 60), MAT.stellaGunmetal());
  mesh(g, extrude(ribbon(stemPts.map(([x, y, w]) => [x, y, w * 0.46])), 0.62, 0.14, 55), MAT.stellaGunmetal());

  // F. Slim tapered saddle-curved forged reel foot flush at y = 11.10 (Ocea Plugger seat!)
  const footShape = new T.Shape();
  footShape.moveTo(-2.95, 10.95);
  footShape.quadraticCurveTo(-3.06, 11.10, -2.84, 11.10);
  footShape.lineTo(4.84, 11.10);
  footShape.quadraticCurveTo(5.06, 11.10, 4.95, 10.95);
  footShape.quadraticCurveTo(3.10, 10.68, 1.48, 10.54);
  footShape.lineTo(-0.22, 10.54);
  footShape.quadraticCurveTo(-1.55, 10.68, -2.95, 10.95);
  const footGeo = extrude(footShape, 1.00, 0.13, 60);
  (function applyFootSaddle(geo) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      pos.setY(i, y - 0.18 * z * z * (y > 10.85 ? 1.0 : 0.45));
    }
    smooth(geo, 60);
  })(footGeo);
  mesh(g, footGeo, MAT.stellaGunmetal());

  // Bright Mirror-Chrome Angular V-Prow Rear Protector (#19603 — Photos 1, 2, 4!)
  g = def('guard', root, {
    n: 'Rear Protector (19603)', g: 'body', ex: [-4.4, -1.1, 0], pin: [-5.20, -1.22, 0],
    t: 'Mirror-chrome angular V-prow Rear Protector (#19603) armoring the lower Hagane body and worm-shaft housing with twin recessed underside slots.',
    f: [['Part No.', '19603 (1011E)'], ['Finish', 'Mirror Chrome']],
  });
  const guardShape = splineShape([
    [-1.45, -1.62], [-2.68, -2.02], [-3.78, -2.30], [-4.62, -2.00],
    [-5.34, -1.24], [-4.94, -0.22], [-4.26,  0.78], [-3.58,  1.45],
    [-3.38,  1.18], [-4.02,  0.32], [-4.58, -0.82], [-3.88, -1.62],
    [-2.58, -1.62], [-1.45, -1.34],
  ]);
  const guardGeo = extrude(guardShape, 1.66, 0.34, 48);
  (function taperGuardZ(geo) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const rearT = x < -3.3 ? clampVal((-3.3 - x) / 2.1, 0, 1) : 0;
      const lowerT = y < -1.1 ? clampVal((-1.1 - y) / 1.3, 0, 1) : 0;
      pos.setZ(i, z * (1.0 - 0.34 * rearT - 0.18 * lowerT));
    }
    smooth(geo, 48);
  })(guardGeo);
  mesh(g, guardGeo, MAT.stellaChrome());
  // Raised mirror-chrome faceted spine crest along the outer V-prow (catches studio key/rim gleam from Hero side!)
  const spineShape = splineShape([
    [-3.62,  1.36], [-4.45,  0.25], [-5.44, -1.24], [-4.65, -2.08], [-3.76, -2.36],
    [-3.64, -2.04], [-4.50, -1.80], [-5.14, -1.18], [-4.22,  0.18], [-3.48,  1.22],
  ]);
  mesh(g, extrude(spineShape, 0.56, 0.24, 48), MAT.stellaChrome());
  // Recessed dark rear underside pocket with twin vertical slots (Photo 4!)
  mesh(g, new T.BoxGeometry(0.58, 0.22, 0.56), MAT.stellaAccent(), [-4.72, -1.78, 0], [0, 0, -0.68]);
  mesh(g, new T.BoxGeometry(0.42, 0.12, 0.10), MAT.black(), [-4.76, -1.82, -0.14], [0, 0, -0.68]);
  mesh(g, new T.BoxGeometry(0.42, 0.12, 0.10), MAT.black(), [-4.76, -1.82,  0.14], [0, 0, -0.68]);

  g = def('guardScrews', root, {
    n: 'Rear Protector & Body Screws (3561)', g: 'body', ex: [-5.3, -1.4, 0], pin: [-4.68, -1.76, 0],
    t: 'Corrosion-proof flush stainless fasteners (#3561) securing the mirror-chrome Rear Protector and Side Cover Assembly.',
    f: [['Part No.', '3561 (10MT4)']],
  });
  mesh(g, cylX(0.11, -4.90, -4.55, 20), MAT.chrome(), [0, -1.78, 0]);
  screwZ(g, [-3.72, 1.45, -1.32], -1);

  g = def('oring', root, {
    n: 'Body Seal (19589)', g: 'body', inside: true, ex: [0, 0, 3.6], pin: [GX, GY + BODY_R, BODY_HALF],
    t: 'Full-perimeter waterproof Body Seal (#19589) and Body Flange Seal (#15710) delivering IPX8 X-Shield protection.',
    f: [['Part No.', '19589 / 15710']],
  });
  mesh(g, torusZ(2.44, 0.065, 1.44), MAT.rubber(), [GX, GY, 0]);

  // Flush Contoured Teardrop Side Cover Assembly (#19528 — NO circular gold sticker!)
  g = def('plate', root, {
    n: 'Side Cover Assembly (19528)', g: 'body', shell: true, ex: [0, 0, 5.0], pin: [GX, GY + 1.65, 1.72],
    t: 'Flush cold-forged aluminum Side Cover Assembly (#19528) in liquid-gloss dark gunmetal with stepped handle boss and recessed stainless screw.',
    f: [['Part No.', '19528 (10E13)']],
  });
  const coverShape = splineShape([
    [ 0.42,  1.25], [-0.75,  2.55], [-2.15,  3.15], [-3.62,  2.35],
    [-4.22,  0.85], [-4.05, -0.72], [-2.85, -1.52], [-0.95, -1.32], [0.35, -0.55],
  ]);
  mesh(g, extrude(coverShape, 0.18, 0.14, 52), MAT.stellaGunmetal(), [0, 0, 1.46]);
  mesh(g, latheZ([
    [1.46, 1.32], [1.62, 1.18], [1.74, 0.96], [1.86, 0.80], [1.86, 0.56],
  ], 64), MAT.stellaGunmetal(), [GX, GY, 0]);
  // Signature exposed upper-rear stainless Side Cover screw (Photo 1!)
  mesh(g, cylZ(0.14, 1.48, 1.62, 24), MAT.chrome(), [-3.65, 1.75, 0]);
  mesh(g, new T.BoxGeometry(0.14, 0.03, 0.03), MAT.black(), [-3.65, 1.75, 1.62]);
  mesh(g, new T.BoxGeometry(0.03, 0.14, 0.03), MAT.black(), [-3.65, 1.75, 1.62]);

  // 3-Tier Opposite Handle Screw Cap (#19579): Bright Gold Outer Bezel + Mirror-Chrome Domed Center (Photo 2 & 4!)
  g = def('cap', root, {
    n: 'Handle Screw Cap (19579)', g: 'body', ex: [0, 0, -5.0], pin: [GX, GY, -1.99],
    t: 'Waterproof mirror-chrome Handle Screw Cap (#19579) ringed by a bright 24K anodized gold outer bezel and O-Ring (#12469).',
    f: [['Part No.', '19579 / 12469']],
  });
  mesh(g, latheZ([
    [-1.64, 0.86], [-1.70, 0.88], [-1.86, 0.85], [-1.92, 0.78], [-1.92, 0.62], [-1.64, 0.62],
  ], 64), MAT.stellaGold(), [GX, GY, 0]);
  mesh(g, torusZ(0.62, 0.022, -1.91), MAT.stellaAccent(), [GX, GY, 0]);
  mesh(g, latheZ([
    [-1.64, 0.61], [-1.90, 0.61], [-1.95, 0.56], [-1.98, 0.34], [-1.99, 0.00],
  ], 64), MAT.stellaChrome(), [GX, GY, 0]);

  g = def('bearingGA', root, {
    n: 'Drive Gear S-ARB Bearing A (11018)', g: 'body', inside: true, at: [GX, GY, BODY_HALF - 0.12], ex: [0, 0, 4.2], pin: [0, 0.80, 0],
    t: 'Heavy outer S-ARB bearing (#11018) with Bearing Water Proof (#19588) supporting the Handle Shaft side of the drive gear.',
    f: [['Part No.', '11018 / 19588']],
  });
  bearing(g, 'z', 0.86, 0.42);

  g = def('bearingGB', root, {
    n: 'Drive Gear S-ARB Bearing B (11018)', g: 'body', inside: true, at: [GX, GY, -(BODY_HALF - 0.12)], ex: [0, 0, -3.6], pin: [0, 0.80, 0],
    t: 'Inner S-ARB bearing (#11018) bracing the opposite flange of the Drive Gear Assembly.',
    f: [['Part No.', '11018 (10PDA)']],
  });
  bearing(g, 'z', 0.86, 0.42);

  g = def('gear', handleSpin, {
    n: 'Drive Gear Assembly (21183)', g: 'body', inside: true, ex: [0, 0, 3.0], pin: [0, 2.10, 0],
    t: 'Cold-forged 3D Hagane Drive Gear Assembly (#21183, 6.2 : 1 XG) engineered for explosive 134 cm/turn popper & stickbait retrieves.',
    f: [['Part No.', '21183 (10ECV)'], ['Gear ratio', '6.2 : 1 XG']],
  });
  mesh(g, cylZ(2.22, -0.42, 0.42, 72), MAT.stellaDeepGold());
  gearTeethZ(g, 36, 2.32, 0, 0, new T.BoxGeometry(0.22, 0.15, 0.48), MAT.stellaGold());
  mesh(g, cylZ(0.50, -1.55, 1.55, 36), MAT.steel());

  g = def('pinion', rotorSpin, {
    n: 'Pinion Gear (19731)', g: 'body', inside: true, ex: [5.1, 0, 0], pin: [-0.55, 0.60, 0],
    t: 'Precision-cut brass Pinion Gear (#19731) supported at both ends by X-Ship S-ARB bearings with low-friction InfinityDrive clearance around the main shaft.',
    f: [['Part No.', '19731 (10RTX)']],
  });
  mesh(g, cylX(0.50, -1.75, 2.32, 48), MAT.brass());
  mesh(g, cylX(0.72, -1.45, -0.32, 12), MAT.stellaGold());

  /* =========================================================================
     4. MAIN SHAFT (19527) & WORM SHAFT OSCILLATION (19585 / 19732)
     ========================================================================= */
  // Main Shaft spans base x = -2.35 .. 10.18 -> at full -2.20 back-stroke rear end reaches -4.55 (stays 100% inside Hagane body -5.02!)
  g = def('shaft', osc, {
    n: 'Main Shaft Assembly (19527)', g: 'osc', inside: true, ex: [8.4, 0, 0], pin: [3.2, 0.34, 0],
    t: 'Surface-treated Ø 6.0 mm stainless Main Shaft Assembly (#19527) carrying the Spool Support and Oscillating Pawl slider with minimal sliding friction across the full 22 mm stroke.',
    f: [['Part No.', '19527 (10DV9)'], ['Diameter', '6.0 mm']],
  });
  mesh(g, cylX(0.30, -2.35, 10.18, 36), MAT.chrome());

  const oscSpin = new T.Group();
  oscSpin.position.set(-3.20, -1.10, -0.58);
  root.add(oscSpin);

  g = def('oscGear', oscSpin, {
    n: 'Idle Gear Train & Worm Shaft (19732 / 19585)', g: 'osc', inside: true, ex: [-2.6, -1.1, -1.9], pin: [0, 0.85, 0],
    t: '3-stage Idle Gear reduction (#19732 Large, #19584, #19609 Small) driving the helical Worm Shaft (#19585) on S-ARB bearings for tight, tangle-free PE 6 cross-wrap lay.',
    f: [['Part No.', '19585 / 19732 / 19584 / 19609']],
  });
  mesh(g, cylZ(0.96, -0.20, 0.20, 48), MAT.stellaDeepGold());
  gearTeethZ(g, 20, 1.00, 0, 0, new T.BoxGeometry(0.14, 0.10, 0.24), MAT.stellaGold());
  mesh(g, cylX(0.24, -1.45, 2.25, 32), MAT.chrome(), [0.35, -0.42, 0.12]);
  for (let i = 0; i < 9; i++) {
    mesh(g, torusX(0.25, 0.032, -1.20 + i * 0.40), MAT.stellaGold(), [0.35, -0.42, 0.12]);
  }

  g = def('slider', osc, {
    n: 'Oscillating Pawl & Slider (12459 / 19583)', g: 'osc', inside: true, ex: [-1.3, 0, -2.5], pin: [-2.2, -0.45, -0.3],
    t: 'Oscillating Pawl (#12459), Pawl Cover (#12457), and Slider Bushing (#19583) riding along the helical worm shaft grooves to reciprocate the spool smoothly.',
    f: [['Part No.', '12459 / 12457 / 19583']],
  });
  mesh(g, new T.BoxGeometry(0.90, 1.72, 0.40), MAT.steel(), [-2.15, -0.58, -0.30]);
  mesh(g, cylX(0.18, -2.45, -1.85, 20), MAT.stellaGold(), [0, -1.45, -0.30]);

  g = def('rod', root, {
    n: 'Dual Oscillating Guides (19581)', g: 'osc', inside: true, ex: [-1.1, 0, -3.0], pin: [-2.65, -0.88, -0.25],
    t: 'Twin hardened Oscillating Guides (#19581) stabilizing the main shaft slider above and below the worm shaft under extreme drag loads.',
    f: [['Part No.', '19581 (2× Guides)']],
  });
  mesh(g, cylX(0.095, -4.4, -0.55, 20), MAT.silver(), [0, -0.90, -0.24]);
  mesh(g, cylX(0.095, -4.4, -0.55, 20), MAT.silver(), [0, 0.90, -0.24]);

  /* =========================================================================
     5. 80 mm FLAT-BLADE POWER HANDLE (19726) & MATTE EGG POWER KNOB (19661)
     ========================================================================= */
  g = def('collar', handleSpin, {
    n: 'Handle Shaft Cover Assembly (19682)', g: 'handle', ex: [0, 0, 7.8], pin: [0, 0.56, 2.05],
    t: 'Gloss dark-gunmetal Handle Shaft Cover (#19682) accented by a hairline champagne-gold body-seam ring, threading directly into the Hagane Drive Gear.',
    f: [['Part No.', '19682 / 21551']],
  });
  mesh(g, ring('z', 1.84, 0.54, 0.78, 0.072, 48), MAT.stellaGold());
  mesh(g, latheZ(curve([[1.91, 0.78], [2.25, 0.76], [2.62, 0.72], [2.72, 0.62]], 24), 56), MAT.stellaObsidian());

  // Forged Flat-Blade Tapered 80 mm Handle Shank (#19726 — NO fake gold ball joint, NO fake gold collar!)
  g = def('handle', handleSpin, {
    n: '80 mm Handle Shank Assembly (19726)', g: 'handle', ex: [0, 0, 9.2], pin: [0, -4.6, 5.9],
    t: 'Cold-forged 80 mm flat-blade Handle Shank Assembly (#19726) in piano-gloss obsidian gunmetal with machined silver edge chamfer and flush rear stainless swaged axle pin.',
    f: [['Part No.', '19726 / 19671'], ['Length', '80 mm (XG spec)'], ['Gear ratio', '6.2 : 1 XG'], ['Side', 'Left / Right (21552)']],
  });
  const shankCurve = new T.CatmullRomCurve3([
    new T.Vector3(0,  0.00, 2.45),
    new T.Vector3(0, -0.20, 3.25),
    new T.Vector3(0, -1.75, 4.58),
    new T.Vector3(0, -4.60, 5.88),
    new T.Vector3(0, -6.50, 6.18),
    new T.Vector3(0, -ARM,  6.25),
  ], false, 'centripetal');
  const shankGeo = buildFlatBladeShank(
    shankCurve,
    84,
    32,
    (t) => 0.76 - 0.30 * Math.pow(t, 0.85),
    (t) => 0.30 + 0.36 * Math.pow(1 - t, 3.2)
  );
  mesh(g, shankGeo, MAT.stellaObsidian());
  // Crisp machined bright silver outer spine highlight running along the forged bend (Photo 4!)
  const spineRibbonPts = [];
  for (let i = 6; i <= 76; i += 4) {
    const p = shankCurve.getPointAt(i / 84);
    spineRibbonPts.push(new T.Vector3(0, p.y - 0.24, p.z + 0.22));
  }
  mesh(g, taperTube(new T.CatmullRomCurve3(spineRibbonPts), 40, 10, 0.045, 0.032), MAT.stellaChrome());
  // Rounded pivot cap & forged knob lug
  mesh(g, latheZ(curve([[2.25, 0.75], [2.72, 0.75], [2.94, 0.62], [3.04, 0.00]], 24), 48), MAT.stellaObsidian());
  mesh(g, latheZ([[5.95, 0.42], [6.00, 0.47], [6.50, 0.47], [6.55, 0.42]], 48), MAT.stellaObsidian(), [0, -ARM, 0]);
  // Signature flush rear stainless swaged axle pin on -Z side (Photo 2!)
  mesh(g, cylZ(0.24, 5.92, 5.97, 32), MAT.stellaChrome(), [0, -ARM, 0]);
  mesh(g, torusZ(0.25, 0.022, 5.95), MAT.black(), [0, -ARM, 0]);
  // Internal stainless knob spindle shaft
  mesh(g, cylZ(0.19, 6.25, 10.25, 24), MAT.steel(), [0, -ARM, 0]);

  g = def('knobBearingA', handleSpin, {
    n: 'Handle Knob Bearing A (10424)', g: 'handle', inside: true, at: [0, -ARM, KB + 0.45], ex: [0, 0, 11.0], pin: [0, 0.44, 0],
    t: 'Inner shielded S-ARB Ball Bearing (#10424, 5×9×3 mm) with Handle Knob Seal (#12372) inside the matte offshore egg knob.',
    f: [['Part No.', '10424 / 12372']],
  });
  bearing(g, 'z', 0.45, 0.30, 0.25);

  // Signature Matte Charcoal-Black Rubberized Oval Egg Power Knob (#19661 — NO gold ring!)
  g = def('knob', handleSpin, {
    n: 'Offshore Egg Handle Knob (19661)', g: 'handle', shell: true, at: [0, -ARM, 0], ex: [0, 0, 12.2], pin: [0, 1.75, KB + 2.70],
    t: 'Signature Stella SW 14000XG plump ovoid power knob (#19661, 52.8 × 34.8 mm) in velvety matte charcoal-black elastomer on a slender neck — built for high-torque tuna retrieves.',
    f: [['Part No.', '19661 (10RDQ)'], ['Style', 'Matte Rubberized Egg Power Knob']],
  });
  const eggKnobGeo = buildTriaxialLoftZ([
    [6.60, 0.49, 0.49],
    [6.68, 0.54, 0.54],
    [7.58, 0.56, 0.56],
    [8.02, 0.78, 0.70],
    [8.38, 1.48, 1.12],
    [8.84, 2.26, 1.54],
    [9.45, 2.64, 1.74], // Max equator: 52.8 mm × 34.8 mm!
    [9.96, 2.58, 1.71],
    [10.44, 2.20, 1.46],
    [10.78, 1.74, 1.08],
    [10.94, 1.40, 0.68],
    [10.86, 1.32, 0.52],
    [10.86, 0.45, 0.45],
    [6.60, 0.45, 0.45],
  ], 72);
  mesh(g, eggKnobGeo, MAT.stellaKnobRubber());

  g = def('knobBearingB', handleSpin, {
    n: 'Handle Knob Bearing B (11706)', g: 'handle', inside: true, at: [0, -ARM, KB + 3.15], ex: [0, 0, 13.4], pin: [0, 0.44, 0],
    t: 'Outer S-ARB Ball Bearing (#11706, 4×9×4 mm) tucked beneath the recessed gloss-black Handle Knob ID Plate.',
    f: [['Part No.', '11706 (10KX1)']],
  });
  bearing(g, 'z', 0.45, 0.40, 0.20);

  g = def('knobScrew', handleSpin, {
    n: 'Handle Knob Axle Screw (2110)', g: 'handle', inside: true, ex: [0, 0, 14.1], pin: [0.15, -ARM, KB + 3.52],
    t: 'Internal stainless axle Screw (#2110) securing the egg knob onto the forged handle spindle beneath the recessed ID plate.',
    f: [['Part No.', '2110 (103E9)']],
  });
  screwZ(g, [0, -ARM, KB + 3.52], 1);

  // Flush Recessed Piano-Gloss Black Stadium ID Plate (#15848) + Twin Bright Stainless Phillips Screws (#8174 — Photo 1!)
  g = def('knobCap', handleSpin, {
    n: 'Handle Knob ID Plate & Screws (15848 / 8174)', g: 'handle', at: [0, -ARM, 0], ex: [0, 0, 14.8], pin: [0, 0.48, KB + 4.25],
    t: 'Flush recessed piano-gloss black stadium ID Plate (#15848) fastened into the matte rubber egg knob by twin bright stainless Phillips screws (#8174).',
    f: [['Part No.', '15848 / 8174 (2× M2.6)']],
  });
  mesh(g, extrude(stadiumShape(3.36, 0.96, 0.42), 0.10, 0.032, 42), MAT.stellaGlossBlack(), [0, 0, 10.92]);
  // Twin bright stainless Phillips screws (#8174) at left & right ends of the stadium plate!
  [-1.16, 1.16].forEach((sx, idx) => {
    mesh(g, ring('z', 10.96, 0.19, 0.23, 0.04, 32), MAT.black(), [sx, 0, 0]);
    mesh(g, latheZ([[10.95, 0.185], [10.995, 0.185], [11.015, 0.14], [11.022, 0]], 32), MAT.stellaChrome(), [sx, 0, 0]);
    const rotZ = idx === 0 ? 0.18 : -0.24;
    mesh(g, new T.BoxGeometry(0.18, 0.036, 0.024), MAT.black(), [sx, 0, 11.016], [0, 0, rotZ]);
    mesh(g, new T.BoxGeometry(0.036, 0.18, 0.024), MAT.black(), [sx, 0, 11.016], [0, 0, rotZ]);
  });

  /* --- Explode axes & finalization --------------------------------------- */
  const axes = new T.Group();
  root.add(axes);
  (function () {
    function dashed(a, b) {
      const geo = new T.BufferGeometry().setFromPoints([new T.Vector3(a[0], a[1], a[2]), new T.Vector3(b[0], b[1], b[2])]);
      const l = new T.Line(geo, new T.LineDashedMaterial({ color: 0xdcb760, dashSize: 0.42, gapSize: 0.26, transparent: true, opacity: 0 }));
      l.computeLineDistances();
      axes.add(l);
    }
    const kx = GX + Math.sin(HANDLE_REST) * ARM;
    const ky = GY - Math.cos(HANDLE_REST) * ARM;
    dashed([-8.2, 0, 0], [34.0, 0, 0]);
    dashed([GX, GY, -5.8], [GX, GY, KB + 17]);
    dashed([kx, ky, KB + 5], [kx, ky, KB + 17]);
  })();

  ORDER.sort((a, b) => GROUP_ORDER.indexOf(INFO[a].group) - GROUP_ORDER.indexOf(INFO[b].group));
  const pickables = finalizeParts({ order: ORDER, parts: P, info: INFO, root });

  const STEP_OF = {};
  STELLA_STRIP_STEPS.forEach((st, k) => { st.p.forEach((id) => { STEP_OF[id] = k; }); });
  ORDER.forEach((id) => {
    const p = P[id];
    p.st = 0;
    p.out = 0;
    p.sx = STELLA_STRIP_EX[id] ? new T.Vector3().fromArray(STELLA_STRIP_EX[id]) : p.ex.clone().multiplyScalar(0.55);
  });

  ['felt1', 'felt2', 'felt3'].forEach((id) => {
    const m = P[id].meshes[0];
    m.geometry.computeBoundingBox();
    const x0 = m.geometry.boundingBox.min.x;
    m.geometry.translate(-x0, 0, 0);
    m.position.x += x0;
  });

  return {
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
  };
}
