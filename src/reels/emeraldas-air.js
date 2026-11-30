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
  mergedInstances,
  mesh,
  poly,
  ribbon,
  ring,
  rodBetween,
  screwZ,
  smooth,
  splineShape,
  taperTube,
  torusX,
  torusZ,
} from '../engine/geometry.js';
import {
  makeDragMedallionTex,
  makeMqPlateTex,
  makeRotorDecalTex,
  makeSpoolSkirtTex,
} from '../engine/textures.js';

export const REEL_SPEC = {
  id: 'emeraldas-air-pc-lt2500-h',
  gearRatio: 5.7,
  oscRatio: 0.55,
  gx: -1.57,
  gy: 0.75,
  kb: 5.6,
  arm: 5.5,
  handleRest: 0.615,
  rotorRest: Math.PI / 2,
  stroke: 0.69,
  bodyR: 2.05,
  bodyHalf: 1.15,
  guideX: 65,
  guideY: 6.2,
  rx: 3.85,
  ry: 2.85,
  wireR: 4.5,
  rollerTilt: 0.78,
  rollerRadius: 0.19,
  groove: 0.19 + 0.035,
  bailOpen: -2.97,
  dragTeeth: 18,
  lineCap: 200,
  lineStart: 150,
  lineR0: 1.80,
  lineRFull: 80 / (2 * Math.PI * 5.7),
  braidSectionM: 5,
  braidColors: [0xf1d72a, 0x2b78f0, 0x2fbf5a, 0x8a52d8, 0xe23b3b],
  braidNames: ['yellow', 'blue', 'green', 'purple', 'red'],
};

export const GROUPS = {
  spool:  { label: 'Spool and drag',  view: [2.05, 1.2] },
  rotor:  { label: 'Rotor and bail',  view: [2.4, 1.1] },
  body:   { label: 'Body and gears',  view: [2.75, 1.25] },
  osc:    { label: 'Oscillation',     view: [0.6, 1.3] },
  handle: { label: 'Handle',          view: [2.85, 1.35] },
};

export const GROUP_ORDER = ['spool', 'rotor', 'body', 'osc', 'handle'];

export const STRIP_STEPS = [
  { t: 'Drag knob', v: [2.2, 1.3], p: ['dragKnob', 'dragSeal'],
    d: 'The knob threads onto the main shaft and presses on the drag stack. Its seal covers the stack inside the spool.' },
  { t: 'Drag stack', v: [2.2, 1.3], p: ['clip', 'wTop', 'felt1', 'wEar', 'felt2', 'wKey', 'felt3'],
    d: 'The retainer holds the stack in the spool. With enough pull, the spool and eared washer turn past the washers keyed to the shaft.' },
  { t: 'Spool and its supports', v: [2.3, 1.3], p: ['spool', 'spoolBearing', 'click', 'shims'],
    d: 'The bearings let the spool turn under drag. The shims set where the spool sits on the shaft, which shifts the line lay.' },
  { t: 'Bail and roller', v: [2.5, 1.2], p: ['holderScrew', 'holder', 'wire', 'leverScrew', 'lever', 'collarA', 'collarB', 'roller', 'rollerBearing', 'spring'],
    d: 'The bail guides line to the roller. Two bearings support the roller, and the spring holds the bail in its open or closed position.' },
  { t: 'Rotor nut assembly', v: [2.3, 1.35], p: ['nutLock', 'nut'],
    d: 'The nut clamps the rotor to the pinion. A bearing and collar near the nut guide the main shaft.' },
  { t: 'Rotor', v: [2.4, 1.35], p: ['rotor', 'friction'],
    d: 'The rotor transmits the pinion’s rotation to the bail, which carries line around the spool during retrieve.' },
  { t: 'Handle and knob', v: [2.85, 1.4], p: ['collar', 'handle', 'knobCap', 'knobScrew', 'knobBearingB', 'knob', 'knobBearingA'],
    d: 'The handle threads into the drive gear. The round knob turns freely on its two bearings.' },
  { t: 'Anti-reverse and front bearing', v: [2.4, 1.35], p: ['frontPlate', 'clutch', 'sleeve', 'bearingPF'],
    d: 'The one-way clutch locks the pinion against reverse rotation. The front bearing holds the pinion on its axis.' },
  { t: 'Monocoque housing', v: [2.95, 1.3], p: ['guardScrews', 'guard', 'cap', 'plate', 'oring', 'bearingGA'],
    d: 'A threaded side plate and O-ring close the one-piece housing. The plate carries the outer drive-gear bearing.' },
  { t: 'Drive gear', v: [2.95, 1.25], p: ['gear', 'bearingGB'],
    d: 'The drive gear turns the pinion and powers the oscillation cam. Its second bearing sits in the far side of the body.' },
  { t: 'Shaft, pinion and oscillation cam', v: [2.6, 1.25], p: ['slider', 'rod', 'oscGear', 'shaft', 'pinion', 'bearingPR'],
    d: 'The cam and slider move the shaft and spool axially. The pinion turns around the shaft with clearance.' },
];

export const STRIP_EX = {
  shaft: [9, 0, 0],
  bearingPR: [4.5, 0, 0],
  pinion: [6.5, 0, 0],
  gear: [0, 0, 3.2],
  slider: [-1.2, 0, -2.6],
  rod: [-1.4, 0, -3.2],
};

export const DRAG_SHIFT = {
  wKey: -0.025,
  felt2: -0.035,
  wEar: -0.06,
  felt1: -0.075,
  wTop: -0.1,
  dragKnob: -0.1,
  dragSeal: -0.1,
};

export const FISH = {
  squid:    { name: 'Squid',     bursts: [[0.3, 1.0, 1.1], [1.9, 1.3, 1.25], [3.7, 0.8, 0.9], [5.0, 0.9, 0.7]] },
  bigsquid: { name: 'Big squid', bursts: [[0.3, 1.2, 2.3], [2.0, 1.5, 2.6], [4.0, 1.0, 1.9], [5.4, 0.9, 1.3]] },
  bass:     { name: 'Sea bass',  bursts: [[0.2, 1.6, 4.4], [2.3, 1.2, 5.0], [4.0, 1.5, 3.9], [5.8, 1.0, 2.4]] },
};

Object.keys(FISH).forEach((k) => {
  const f = FISH[k];
  f.end = 0;
  f.peak = 0;
  f.bursts.forEach((b) => {
    f.end = Math.max(f.end, b[0] + b[1]);
    f.peak = Math.max(f.peak, b[2]);
  });
  f.end += 0.6;
});

export function fishPull(f, t) {
  let v = 0.15;
  f.bursts.forEach((b) => {
    const u = (t - b[0]) / b[1];
    if (u > 0 && u < 1) v += b[2] * Math.pow(Math.sin(Math.PI * u), 1.5);
  });
  return Math.max(0, v * (1 + 0.04 * Math.sin(t * 23) + 0.03 * Math.sin(t * 61)));
}

export function buildEmeraldasAir(scene) {
  const {
    gearRatio: GEAR_RATIO,
    oscRatio: OSC_RATIO,
    gx: GX,
    gy: GY,
    kb: KB,
    arm: ARM,
    handleRest: HANDLE_REST,
    stroke: STROKE,
    bodyR: BODY_R,
    bodyHalf: BODY_HALF,
    guideX: GUIDE_X,
    guideY: GUIDE_Y,
    rx: RX,
    ry: RY,
    wireR: WIRE_R,
    rollerTilt: ROLLER_TILT,
    rollerRadius: ROLLER_RADIUS,
    dragTeeth: DRAG_TEETH,
  } = REEL_SPEC;

  const INFO = {};
  const ORDER = [];
  const P = {};

  // Units are centimetres. Built with handle on local +Z, mirrored to product-photo pose.
  const root = new T.Group();
  root.scale.z = -1;
  scene.add(root);

  function def(id, parent, o) {
    const g = new T.Group();
    g.name = id;
    if (o.at) g.position.set(o.at[0], o.at[1], o.at[2]);
    parent.add(g);
    INFO[id] = {
      name: o.n,
      group: o.g,
      text: o.t,
      facts: o.f || [],
      view: o.v || GROUPS[o.g].view,
      internal: !!o.inside,
    };
    P[id] = {
      id,
      g,
      ex: new T.Vector3(o.ex[0], o.ex[1], o.ex[2]),
      meshes: [],
      materials: [],
      anchor: new T.Object3D(),
      base: null,
      shell: !!o.shell,
      internal: !!o.inside,
    };
    P[id].anchor.position.set(o.pin[0], o.pin[1], o.pin[2]);
    g.add(P[id].anchor);
    ORDER.push(id);
    return g;
  }

  const osc = new T.Group(); root.add(osc);
  const rotorSpin = new T.Group(); root.add(rotorSpin);
  const handleSpin = new T.Group(); handleSpin.position.set(GX, GY, 0); root.add(handleSpin);

  // Helpers for UV-mapped procedural decals under root.scale.z = -1 mirroring
  function flipU(geo) {
    const uv = geo.attributes.uv;
    if (uv) {
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      uv.needsUpdate = true;
    }
    return geo;
  }

  function texMat(key, opts) {
    const mat = new T.MeshPhysicalMaterial({ side: T.DoubleSide, ...opts });
    mat.userData.matKey = key;
    return mat;
  }

  /* --- Spool and drag ---------------------------------------------------- */
  const FELT = 'Soaked in drag grease, it slips against the metal washers on either side. That controlled slip is the drag.';
  let g;

  g = def('dragKnob', osc, {
    n: 'Drag knob', g: 'spool', shell: true, ex: [21.1, 0, 0], pin: [6.26, 1.3, 0.45],
    t: 'A split-fluted polished bar on a matte black ringed face framed by a notched silver bezel. It screws onto the tip of the main shaft and presses on the washer stack inside the spool: more turns, more pressure, more drag.',
    f: [['Rated max drag', '10 kgf at the line'], ['Simulated torque', 'Illustrative']],
  });
  (function () {
    // 1. Matte black stepped inner disc with 6 crisp concentric rings (matching step_10 & step_39)
    const face = [[5.42, 0.6], [5.42, 0.95], [5.47, 1.0], [5.57, 1.05], [5.76, 1.32], [5.77, 1.98], [5.83, 1.98], [5.83, 1.72]];
    for (let i = 0; i < 6; i++) {
      const rOuter = 1.66 - i * 0.19;
      const rInner = rOuter - 0.14;
      face.push([5.84, rOuter], [5.885, rOuter - 0.025], [5.885, rInner + 0.025], [5.84, rInner]);
    }
    face.push([5.85, 0.48], [5.88, 0.44], [5.88, 0]);
    mesh(g, latheX(face, 160), MAT.black());

    // 2. Bright polished silver/chrome outer stepped bezel ring with opposed curved finger notches
    const bezelPts = [
      [5.75, 1.92], [5.75, 2.09], [5.82, 2.13], [5.95, 2.12],
      [6.02, 2.06], [6.03, 1.94], [5.97, 1.84], [5.94, 1.72],
      [5.84, 1.68], [5.83, 1.92], [5.75, 1.92],
    ];
    mesh(g, latheX(bezelPts, 160), MAT.chrome());
    // Subtle dark outer accent groove between bezel steps
    mesh(g, torusX(1.70, 0.024, 5.88), MAT.dark());
    // Opposed curved finger-notch reliefs on left/right flanks of outer silver bezel (step_10)
    [-1, 1].forEach((s) => {
      const notch = extrude(poly([
        [0.64, s * 1.64], [0.42, s * 1.84], [-0.42, s * 1.84], [-0.64, s * 1.64],
        [-0.48, s * 1.56], [0.48, s * 1.56],
      ]), 0.11, 0.03, 40);
      notch.rotateY(Math.PI / 2);
      notch.rotateX(Math.PI / 2);
      notch.translate(5.90, 0, 0);
      mesh(g, notch, MAT.black());
    });

    // 3. Split / hollow-fluted polished silver central wing bar (two raised parallel rails flaring into outer ring)
    [-1, 1].forEach((sideY) => {
      // Recessed dark flute channel down the center of each wing
      const fluteShape = poly([
        [-0.14, sideY * 0.42], [0.14, sideY * 0.42],
        [0.24, sideY * 1.82], [-0.24, sideY * 1.82],
      ]);
      const flute = extrude(fluteShape, 0.16, 0.03, 35);
      flute.rotateY(Math.PI / 2);
      flute.translate(6.00, 0, 0);
      mesh(g, flute, MAT.dark());

      // Two raised parallel polished chrome rails framing the hollow flute and flaring smoothly into the outer ring
      [-1, 1].forEach((sideZ) => {
        const railShape = poly([
          [sideZ * 0.10, sideY * 0.40],
          [sideZ * 0.25, sideY * 0.44],
          [sideZ * 0.23, sideY * 1.38],
          [sideZ * 0.34, sideY * 1.68],
          [sideZ * 0.56, sideY * 1.92],
          [sideZ * 0.46, sideY * 2.02],
          [sideZ * 0.24, sideY * 1.96],
          [sideZ * 0.15, sideY * 1.66],
          [sideZ * 0.10, sideY * 1.30],
        ]);
        const rail = extrude(railShape, 0.24, 0.055, 45);
        rail.rotateY(Math.PI / 2);
        rail.translate(6.10, 0, 0);
        mesh(g, rail, MAT.chrome());
      });
    });

    // 4. Central brushed gunmetal medallion in a raised bright silver bezel with Daiwa D-Vec emblem
    mesh(g, latheX(curve([
      [5.94, 0.54], [6.08, 0.53], [6.20, 0.50], [6.27, 0.45],
      [6.28, 0.41], [6.25, 0.39], [6.25, 0],
    ], 36), 96), MAT.chrome());
    const medGeo = flipU(new T.CircleGeometry(0.405, 64));
    medGeo.rotateY(Math.PI / 2);
    medGeo.translate(6.268, 0, 0);
    mesh(g, medGeo, texMat('dragMedallion', {
      map: makeDragMedallionTex(),
      metalness: 0.48,
      roughness: 0.24,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
    }));
  })();

  g = def('dragSeal', osc, {
    n: 'Drag knob seal', g: 'spool', inside: true, ex: [20.35, 0, 0], pin: [5.56, 1.08, 0],
    t: 'A rubber ring under the knob that keeps salt water and sand out of the drag washers.',
  });
  mesh(g, torusX(1.08, 0.05, 5.56), MAT.rubber());

  g = def('clip', osc, {
    n: 'Retainer clip', g: 'spool', inside: true, ex: [19.84, 0, 0], pin: [5.46, 1.24, 0],
    t: 'A spring wire ring that snaps into a groove in the spool and holds the drag washers in place when the knob is off.',
  });
  mesh(g, torusX(1.24, 0.03, 5.46), MAT.steel());

  function washer(id, name, x, ex, kind, text) {
    const w = def(id, osc, { n: name, g: 'spool', inside: true, ex: [ex, 0, 0], pin: [x + 0.03, 1.0, 0.3], t: text });
    if (kind === 'felt') mesh(w, ring('x', x, 0.3, 1.2, 0.07), MAT.felt());
    else {
      mesh(w, ring('x', x, 0.22, 1.18, 0.05), MAT.silver());
      if (kind === 'ear') {
        mesh(w, new T.BoxGeometry(0.05, 0.28, 0.3), MAT.silver(), [x + 0.025, 1.22, 0]);
        mesh(w, new T.BoxGeometry(0.05, 0.28, 0.3), MAT.silver(), [x + 0.025, -1.22, 0]);
      }
    }
  }
  washer('wTop', 'Keyed drag washer', 5.34, 19.36, 'key', 'Locked to the main shaft by its shaped centre hole, so it cannot turn. The knob presses on this one first.');
  washer('felt1', 'Felt drag washer', 5.26, 18.94, 'felt', FELT);
  washer('wEar', 'Eared drag washer', 5.18, 18.52, 'ear', 'Its two ears sit in slots in the spool, so it turns with the spool while the keyed washers stay still.');
  washer('felt2', 'Felt drag washer', 5.1, 18.1, 'felt', FELT);
  washer('wKey', 'Keyed drag washer', 5.02, 17.68, 'key', 'A second washer locked to the main shaft. Alternating fixed and turning washers multiplies the friction surface.');
  washer('felt3', 'Felt drag washer', 4.94, 17.26, 'felt', FELT);

  g = def('spool', osc, {
    n: 'Spool', g: 'spool', shell: true, ex: [15.9, 0, 0], pin: [2.6, 1.65, 1.62],
    t: 'A shallow 2500-size LC-ABS spool for thin braid. The skirt carries angled emerald-teal cutout ports and a Perfect Line Stopper clip, the ribbed arbor holds the line, and the front cup houses the drag stack.',
    f: [['Capacity', 'PE 0.8 – 200 m'], ['Size', 'LT 2500'], ['Family', 'Airdrive LC-ABS spool']],
  });
  (function () {
    // Silver machined aluminum spool body & ribbed arbor (front outer flange transitions cleanly to teal LC-ABS lip)
    mesh(g, latheX([
      [3.55, 2.12], [1.74, 2.12], [1.68, 2.17], [1.69, 2.27], [1.74, 2.30], [3.62, 2.30], [3.72, 2.26],
      [3.78, 2.14], [3.80, 1.86], [3.84, 1.80], [5.28, 1.80], [5.32, 1.86], [5.34, 2.14],
      [5.54, 2.13], [5.60, 2.11], [5.61, 1.34], [5.58, 1.30], [4.90, 1.30],
      [4.90, 0.35], [3.90, 0.35], [3.90, 0.60], [3.80, 0.60],
    ], 160), MAT.silver());

    // Thick, multi-stepped vibrant anodized emerald-teal LC-ABS front casting lip (matching step_8, step_10, step_39, step_47)
    mesh(g, latheX([
      [5.32, 2.13], [5.35, 2.23], [5.41, 2.32], [5.50, 2.34],
      [5.57, 2.31], [5.63, 2.24], [5.65, 2.16], [5.61, 2.12],
      [5.54, 2.11], [5.32, 2.13],
    ], 160), MAT.teal());
    // Subtle dark machined micro-undercut ring behind the teal LC-ABS lip
    mesh(g, torusX(2.16, 0.018, 5.33), MAT.dark());

    // Merge all 13 spool arbor ribs into a single draw call.
    const ribTransforms = [];
    for (let i = 0; i < 13; i++) ribTransforms.push({ pos: [3.96 + i * 0.105, 0, 0] });
    mergedInstances(g, torusX(1.803, 0.014, 0), ribTransforms, MAT.steel());

    // High-res cylindrical skirt graphic overlay (angled emerald-teal ports, diagonal slashes, Emeraldas & D-Vec markings)
    const skirtGeo = flipU(new T.CylinderGeometry(2.307, 2.307, 1.86, 128, 1, true));
    skirtGeo.rotateZ(-Math.PI / 2);
    skirtGeo.translate(2.68, 0, 0);
    mesh(g, skirtGeo, texMat('spoolSkirt', {
      map: makeSpoolSkirtTex(),
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 0.36,
      clearcoatRoughness: 0.18,
    }));

    // Crisp anodized emerald-teal accent rings bounding the spool skirt
    mesh(g, torusX(2.305, 0.025, 1.75), MAT.teal());
    mesh(g, torusX(2.295, 0.018, 3.63), MAT.teal());

    // 3D Perfect Line Stopper clip seated in recessed pocket on upper skirt (aligned with u = 0.655 on makeSpoolSkirtTex)
    const clipTheta = Math.PI * 2 * (1 - 0.655);
    const clipNy = -Math.sin(clipTheta);
    const clipNz = Math.cos(clipTheta);
    const clipGroup = new T.Group();
    clipGroup.position.set(3.27, 2.304 * clipNy, 2.304 * clipNz);
    clipGroup.rotation.x = clipTheta + Math.PI / 2;
    g.add(clipGroup);

    // Recessed silver/dark bezel surround framing the clip pocket
    const bezelShape = new T.Shape();
    bezelShape.moveTo(-0.18, -0.27);
    bezelShape.lineTo(0.18, -0.27);
    bezelShape.quadraticCurveTo(0.22, -0.27, 0.22, -0.22);
    bezelShape.lineTo(0.22, 0.22);
    bezelShape.quadraticCurveTo(0.22, 0.27, 0.18, 0.27);
    bezelShape.lineTo(-0.18, 0.27);
    bezelShape.quadraticCurveTo(-0.22, 0.27, -0.22, 0.22);
    bezelShape.lineTo(-0.22, -0.22);
    bezelShape.quadraticCurveTo(-0.22, -0.27, -0.18, -0.27);
    const bezelGeo = extrude(bezelShape, 0.04, 0.015, 35);
    bezelGeo.rotateX(Math.PI / 2);
    mesh(clipGroup, bezelGeo, MAT.dark(), [0, 0.012, 0]);

    // Matte black sculpted horizontal rounded-rectangular Perfect Line Stopper tab (step_47 & step_8)
    const tabShape = new T.Shape();
    tabShape.moveTo(-0.11, -0.21);
    tabShape.lineTo(0.11, -0.21);
    tabShape.quadraticCurveTo(0.15, -0.21, 0.15, -0.16);
    tabShape.lineTo(0.15, 0.16);
    tabShape.quadraticCurveTo(0.15, 0.21, 0.11, 0.21);
    tabShape.lineTo(-0.11, 0.21);
    tabShape.quadraticCurveTo(-0.15, 0.21, -0.15, 0.16);
    tabShape.lineTo(-0.15, -0.16);
    tabShape.quadraticCurveTo(-0.15, -0.21, -0.11, -0.21);
    const tabGeo = extrude(tabShape, 0.075, 0.025, 40);
    tabGeo.rotateX(Math.PI / 2);
    mesh(clipGroup, tabGeo, MAT.black(), [0.01, 0.055, 0]);
    // Subtle raised center grip ridge on clip tab
    mesh(clipGroup, new T.BoxGeometry(0.08, 0.025, 0.26), MAT.charcoal(), [0.02, 0.105, 0]);
  })();

  g = def('spoolBearing', osc, {
    n: 'Spool bearings', g: 'spool', inside: true, at: [4.2, 0, 0], ex: [12.6, 0, 0], pin: [0, 0.35, 0],
    t: 'The bearing in the spool and the bearing in its metal support let the spool rotate smoothly around the main shaft when the drag slips.',
    f: [['Support', '2 CRBB']],
  });
  bearing(g, 'x', 0.34, 0.22, 0.12);
  const spoolSupport = new T.Group();
  spoolSupport.position.x = -0.49;
  g.add(spoolSupport);
  bearing(spoolSupport, 'x', 0.31, 0.18, 0.12);

  g = def('click', osc, {
    n: 'Drag click wheel', g: 'spool', inside: true, ex: [12.4, 0, 0], pin: [3.66, 0.7, 0],
    t: 'A toothed wheel keyed to the shaft behind the spool. A small pawl in the spool ticks over its teeth, which is the sound you hear when line is pulled.',
  });
  mesh(g, ring('x', 3.6, 0.12, 0.62, 0.12, 64), MAT.brass());
  const clickTransforms = [];
  for (let i = 0; i < DRAG_TEETH; i++) {
    const ca = (i / DRAG_TEETH) * Math.PI * 2;
    clickTransforms.push({ pos: [3.66, Math.cos(ca) * 0.66, Math.sin(ca) * 0.66], rot: [ca, 0, 0] });
  }
  mergedInstances(g, new T.BoxGeometry(0.12, 0.1, 0.12), clickTransforms, MAT.brass());

  g = def('shims', osc, {
    n: 'Spool shims', g: 'spool', inside: true, ex: [11.9, 0, 0], pin: [3.5, 0.42, 0],
    t: 'Thin washers behind the spool. Adding or removing one moves the spool forward or back and changes how the line stacks, flat or tapered.',
  });
  mesh(g, ring('x', 3.48, 0.12, 0.42, 0.03, 48), MAT.silver());
  mesh(g, ring('x', 3.53, 0.12, 0.42, 0.03, 48), MAT.brass());

  /* --- Rotor and bail ---------------------------------------------------- */
  g = def('nut', rotorSpin, {
    n: 'Rotor nut assembly', g: 'rotor', inside: true, ex: [12.8, 0, 0], pin: [1.4, 0.42, 0],
    t: 'Clamps the rotor onto the pinion gear. The bearing and collar at the nut guide the sliding main shaft at the front while the rotor turns.',
  });
  mesh(g, latheX([[1.31, 0.19], [1.31, 0.44], [1.53, 0.44], [1.53, 0.19], [1.31, 0.19]], 6), MAT.steel());
  const nutBearing = new T.Group();
  nutBearing.position.x = 1.62;
  g.add(nutBearing);
  bearing(nutBearing, 'x', 0.36, 0.14, 0.13);
  mesh(g, ring('x', 1.53, 0.116, 0.13, 0.18, 32), MAT.silver());

  g = def('nutLock', rotorSpin, {
    n: 'Rotor nut lock', g: 'rotor', inside: true, ex: [13.25, 0, 0], pin: [1.6, 0.55, 0],
    t: 'A small plate and screw that stop the rotor nut from backing off with vibration.',
  });
  mesh(g, new T.BoxGeometry(0.05, 0.4, 0.5), MAT.black(), [1.57, 0.57, 0]);
  mesh(g, cylX(0.11, 1.59, 1.66, 24), MAT.steel(), [0, 0.72, 0]);

  g = def('rotor', rotorSpin, {
    n: 'Rotor', g: 'rotor', shell: true, ex: [9.3, 0, 0], pin: [0.7, 0, -2.05],
    t: 'Spins around the spool and carries the bail. Each handle turn takes it round 5.7 times. The open arms keep it light so it starts and stops quickly.',
    f: [['Speed', '5.7 turns per handle turn'], ['Rated retrieve', '80 cm per handle turn'], ['Family', 'Airdrive rotor']],
  });
  mesh(g, latheX([
    [0.05, 1.25], [0.05, 2.44], [0.08, 2.5], [0.14, 2.5], [0.17, 2.44], [0.19, 2.1], [0.25, 2.04],
    [2.2, 2.02], [2.27, 1.99], [2.28, 1.94], [1.36, 1.92], [1.3, 1.86], [1.3, 0.5],
  ], 160), MAT.body());
  mesh(g, torusX(2.5, 0.03, 0.11), MAT.teal());
  (function () {
    const arm = splineShape([
      [0.12, 2.36], [0.24, 2.9], [1.3, 3.14], [2.4, 3.12], [3.0, 3.06], [3.28, 2.9],
      [3.26, 2.64], [2.8, 2.58], [1.9, 2.6], [1.0, 2.6], [0.5, 2.6], [0.3, 2.6],
    ]);
    const win = new T.CatmullRomCurve3(
      [[1.45, 2.74], [1.55, 2.94], [2.4, 2.95], [3.0, 2.88], [3.05, 2.74], [2.4, 2.72]].map((p) => new T.Vector3(p[0], p[1], 0)),
      true,
      'centripetal'
    ).getPoints(60);
    const hole = new T.Path();
    win.forEach((v, k) => { if (k) hole.lineTo(v.x, v.y); else hole.moveTo(v.x, v.y); });
    hole.closePath();
    arm.holes.push(hole);
    const geo = extrude(arm, 0.95, 0.14, 50);
    mesh(g, geo, MAT.body());
    mesh(g, geo, MAT.body(), null, [Math.PI, 0, 0]);
    mesh(g, smooth(new T.CapsuleGeometry(0.1, 1.2, 6, 16)), MAT.teal(), [2.25, -2.83, 0], [0, 0, Math.PI / 2]);

    // Crisp silver-white "AIRDRIVE" lettering decals conforming to both rotor arm cheeks (matching step_8.png)
    const armPos = geo.attributes.position;
    const stations = 16;
    const x0 = 0.58;
    const x1 = 1.92;
    const profileY = [];
    for (let i = 0; i <= stations; i++) {
      const xi = x0 + (i / stations) * (x1 - x0);
      let maxY = 3.24;
      let found = false;
      for (let k = 0; k < armPos.count; k++) {
        if (Math.abs(armPos.getZ(k)) > 0.56) continue;
        if (Math.abs(armPos.getX(k) - xi) < 0.09) {
          const vy = armPos.getY(k);
          if (!found || vy > maxY) { maxY = vy; found = true; }
        }
      }
      profileY.push(maxY + 0.048);
    }

    const decalMat = texMat('rotorDecal', {
      map: makeRotorDecalTex(),
      alphaTest: 0.35,
      metalness: 0.25,
      roughness: 0.24,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    [-1, 1].forEach((side) => {
      const pos = [];
      const nrm = [];
      const uv = [];
      const idx = [];
      const halfZ = 0.17;
      for (let i = 0; i <= stations; i++) {
        const t = i / stations;
        const xi = x0 + t * (x1 - x0);
        const yi = side * profileY[i];
        const u = side < 0 ? t : 1 - t;
        // Row 0: z = -halfZ (top in world +Y after rotorRest = PI/2 -> v = 1)
        // Row 1: z = +halfZ (bottom in world -Y -> v = 0)
        pos.push(xi, yi, -halfZ, xi, yi, halfZ);
        nrm.push(0, side, 0, 0, side, 0);
        uv.push(u, 1, u, 0);
      }
      for (let i = 0; i < stations; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
      const dGeo = new T.BufferGeometry();
      dGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      dGeo.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
      dGeo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      dGeo.setIndex(idx);
      const dm = mesh(g, dGeo, decalMat);
      dm.castShadow = false;
    });
  })();

  g = def('friction', root, {
    n: 'Rotor friction ring', g: 'rotor', inside: true, ex: [8.7, 0, 0], pin: [0.1, 1.35, 0],
    t: 'A rubber ring on the body that brushes the rotor lightly, so the rotor does not spin on its own when the bail is open for a cast.',
  });
  mesh(g, torusX(1.35, 0.06, 0.1), MAT.rubber());

  const bailPivot = new T.Group(); bailPivot.position.set(RX, 0, 0); rotorSpin.add(bailPivot);
  const bailArm = new T.Group(); bailArm.position.set(-RX, 0, 0); bailPivot.add(bailArm);

  g = def('lever', bailArm, {
    n: 'Bail arm lever', g: 'rotor', ex: [9.3, 2.4, 0], pin: [4.2, 3.52, -0.15],
    t: 'The bail arm. It runs from the hinge screw down into the roller end cap, holding the line roller, and swings with the bail wire when you open the bail.',
  });
  (function () {
    mesh(g, latheY(curve([[3.32, 0.3], [3.36, 0.34], [3.44, 0.33], [3.49, 0.26], [3.5, 0]], 24), 64), MAT.chrome(), [RX, 0, 0]);
    const path = new T.CatmullRomCurve3([
      new T.Vector3(RX + 0.02, 3.42, -0.12), new T.Vector3(RX + 0.08, 3.46, -0.36),
      new T.Vector3(RX + 0.06, 3.36, -0.58), new T.Vector3(RX + 0.02, 3.2, -0.68),
    ], false, 'centripetal');
    mesh(g, taperTube(path, 40, 24, 0.2, 0.24), MAT.chrome());
  })();

  g = def('leverScrew', rotorSpin, {
    n: 'Lever screw', g: 'rotor', ex: [9.3, 3.4, 0], pin: [RX, 3.56, 0],
    t: 'The hinge screw for the bail arm. The bail swings about the line through this screw and the holder screw.',
  });
  mesh(g, new T.CylinderGeometry(0.13, 0.13, 0.07, 32), MAT.black(), [RX, 3.53, 0]);
  mesh(g, new T.CylinderGeometry(0.06, 0.06, 0.4, 16), MAT.steel(), [RX, 3.3, 0]);

  g = def('collarA', bailArm, {
    n: 'Roller bushing', g: 'rotor', at: [RX, RY, 0], ex: [9.3, 2.0, -0.55], pin: [0, 0.24, 0.3],
    t: 'A collar on the bail-arm side that centres the line roller assembly.',
  });
  mesh(g, latheZ(curve([[0.25, 0.1], [0.25, 0.3], [0.28, 0.35], [0.34, 0.36], [0.38, 0.31], [0.39, 0.1]], 30), 64), MAT.chrome());
  g.rotation.x = ROLLER_TILT;

  g = def('rollerBearing', bailArm, {
    n: 'Line roller bearings', g: 'rotor', inside: true, at: [RX, RY, 0], ex: [9.3, 2.0, -1.1], pin: [0, 0.2, 0],
    t: 'Two corrosion-resistant ball bearings support the roller. Magnetic collars help seal the assembly so the line can keep turning the roller under load.',
    f: [['Support', '2 CRBB'], ['Seal', 'MAGSEALED']],
  });
  [-0.108, 0.108].forEach((z) => {
    const rb = new T.Group();
    rb.position.z = z;
    g.add(rb);
    bearing(rb, 'z', 0.16, 0.13);
  });
  [-0.205, 0.165].forEach((z) => { mesh(g, ring('z', z, 0.065, 0.17, 0.04, 48), MAT.bronze()); });
  mesh(g, cylZ(0.056, -0.225, 0.225, 32), MAT.steel());
  g.rotation.x = ROLLER_TILT;

  g = def('roller', bailArm, {
    n: 'Line roller', g: 'rotor', shell: true, at: [RX, RY, 0], ex: [9.3, 2.0, -1.75], pin: [0, 0.3, 0], v: [1.4, 0.85],
    t: 'The braid runs over the roller’s waisted groove. The roller orbits with the bail and also spins on its own axis as line moves through it. The light mark shows that second motion.',
  });
  g.rotation.x = ROLLER_TILT;
  const rollerSpin = new T.Group();
  g.add(rollerSpin);
  mesh(rollerSpin, latheZ(curve([
    [-0.25, 0.31], [-0.21, 0.33], [-0.15, 0.3], [-0.1, 0.23], [0.0, ROLLER_RADIUS],
    [0.1, 0.23], [0.15, 0.3], [0.21, 0.33], [0.25, 0.31],
  ], 60), 64), MAT.dark());
  [-0.2, 0.2].forEach((z) => { mesh(rollerSpin, torusZ(0.325, 0.012, z), MAT.bronze()); });
  mesh(rollerSpin, new T.BoxGeometry(0.11, 0.022, 0.06), new T.MeshStandardMaterial({ color: 0xf3ede0, roughness: 0.6 }), [0, 0.327, 0.2]);

  g = def('collarB', bailArm, {
    n: 'Roller end cap', g: 'rotor', at: [RX, RY, 0], ex: [9.3, 2.0, -2.4], pin: [0, 0.24, -0.26],
    t: 'The sculpted satin-chrome cap on the outer end of the roller. The bail wire and the bail arm both meet here, and its smooth profile lets the line slide cleanly into the roller.',
  });
  mesh(g, latheZ(curve([[-0.26, 0.1], [-0.26, 0.36], [-0.3, 0.42], [-0.42, 0.45], [-0.58, 0.43], [-0.7, 0.35], [-0.78, 0.2], [-0.8, 0]], 60), 96), MAT.chrome());
  g.rotation.x = ROLLER_TILT;

  g = def('wire', bailArm, {
    n: 'Bail wire', g: 'rotor', ex: [10.6, 0, -3.6], pin: [3.7, 0, -WIRE_R],
    t: 'A slender tubular AIRDRIVE bail that guides line cleanly into the roller. Opening it clears the path for line to peel off the LC-ABS front lip during a cast.',
    f: [['Family', 'Airdrive bail']],
  });
  (function () {
    // Asymmetric parabolic AIRDRIVE bail arch matching step_10.png & step_39.png
    const pts = [];
    for (let k = 0; k <= 48; k++) {
      const u = k / 48;
      const t = u * Math.PI;
      const blend = Math.pow(1 - u, 3);
      const asym = Math.sin(t) * (0.18 * Math.cos(t));
      const archX = RX - Math.sin(t) * 0.22 + Math.sin(t * 2) * 0.08;
      const archY = Math.cos(t) * RY + 0.30 * blend + asym * 0.65;
      const archZ = -0.50 * blend - Math.pow(Math.sin(t), 0.92) * (WIRE_R + 0.12 * (1 - u));
      pts.push(new T.Vector3(archX, archY, archZ));
    }
    mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 200, 0.064, 16), MAT.chrome());
  })();

  g = def('holder', bailArm, {
    n: 'Bail holder', g: 'rotor', ex: [9.3, -2.0, 0], pin: [RX + 0.3, -3.0, 0.2],
    t: 'Holds the far end of the bail wire on the opposite rotor arm and swings with it on the holder screw.',
  });
  mesh(g, new T.SphereGeometry(0.3, 48, 32), MAT.chrome(), [RX, -RY, 0]).scale.set(1.42, 0.96, 1.18);
  mesh(g, latheY(curve([[-RY - 0.14, 0.26], [-RY - 0.24, 0.28], [-RY - 0.32, 0.21], [-RY - 0.34, 0]], 20), 48), MAT.chrome(), [RX, 0, 0]);

  g = def('holderScrew', rotorSpin, {
    n: 'Holder screw', g: 'rotor', ex: [9.3, -3.4, 0], pin: [RX, -3.3, 0],
    t: 'Fixes the bail holder to its rotor arm. It sits on the same hinge line as the lever screw.',
  });
  mesh(g, new T.CylinderGeometry(0.13, 0.13, 0.07, 32), MAT.black(), [RX, -3.25, 0]);
  mesh(g, new T.CylinderGeometry(0.06, 0.06, 0.36, 16), MAT.steel(), [RX, -3.05, 0]);

  g = def('spring', rotorSpin, {
    n: 'Bail spring', g: 'rotor', ex: [9.3, 1.2, 1.8], pin: [2.2, 2.9, 0],
    t: 'Sits inside the rotor arm and snaps the bail open or shut. The reel uses a kick lever to trip the bail on a forward turn. Trip timing in this model is estimated.',
  });
  (function () {
    const pts = [];
    for (let k = 0; k <= 200; k++) {
      const t = k / 200;
      pts.push(new T.Vector3(1.65 + t * 1.25, 2.84 + Math.cos(t * 56) * 0.075, Math.sin(t * 56) * 0.075));
    }
    mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 500, 0.016, 8), MAT.bronze());
    mesh(g, cylX(0.035, 1.6, 2.95, 12), MAT.steel(), [0, 2.84, 0]);
  })();

  /* --- Body and gears ---------------------------------------------------- */
  g = def('body', root, {
    n: 'Body, stem and foot', g: 'body', shell: true, ex: [0, 0, 0], pin: [-0.4, 4.2, 0.36],
    t: 'One rigid shell that holds the gears in line. The stem and the foot that slides into the rod’s reel seat are part of the same piece. Total reel weight is 175 g.',
    f: [['Reel weight', '175 g'], ['Concept', 'LT (light, tough)']],
    v: [2.75, 1.25],
  });
  (function () {
    const h = BODY_HALF;
    const r = BODY_R;
    mesh(g, latheZ([[-h, 0.6], [-h, r - 0.42], [-h + 0.05, r - 0.25], [-h + 0.18, r - 0.1], [-h + 0.4, r], [h - 0.45, r], [h - 0.28, r - 0.06], [h - 0.16, r - 0.2], [h - 0.12, r - 0.4]], 192), MAT.body(), [GX, GY, 0]);
    mesh(g, latheX(curve([[-2.2, 1.08], [-0.6, 1.1], [-0.3, 1.2], [-0.12, 1.28], [-0.02, 1.2], [0, 1.05]], 40), 128), MAT.body());
    mesh(g, extrude(splineShape([[-3.2, 1.2], [-3.75, 0.2], [-3.6, -0.8], [-2.9, -1.45], [-1.6, -1.6], [-0.7, -1.15], [-0.5, -0.2], [-1.2, 0.4], [-2.2, 1.0]]), 1.5, 0.3, 60), MAT.body());
    mesh(g, extrude(ribbon([[-2.1, 2.2, 1.0], [-1.45, 2.9, 0.72], [-0.6, 3.75, 0.5], [0.2, 4.7, 0.36], [0.72, 5.9, 0.3], [0.82, 7.0, 0.31], [0.82, 7.85, 0.5]]), 0.42, 0.2, 60), MAT.body());
    const foot = new T.Shape();
    foot.moveTo(-2.2, 8.12); foot.quadraticCurveTo(-2.3, 8.26, -2.1, 8.26); foot.lineTo(4.1, 8.26); foot.quadraticCurveTo(4.3, 8.26, 4.2, 8.12);
    foot.quadraticCurveTo(2.6, 7.86, 1.5, 7.7); foot.lineTo(0.2, 7.7); foot.quadraticCurveTo(-1.0, 7.86, -2.2, 8.12);
    const fg = extrude(foot, 0.86, 0.14, 60);
    const p = fg.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const z = p.getZ(k);
      p.setY(k, p.getY(k) - 0.22 * z * z * (p.getY(k) > 8.0 ? 1 : 0.4));
    }
    p.needsUpdate = true;
    smooth(fg, 60);
    mesh(g, fg, MAT.body());

    // Right-side matte charcoal rounded-triangular inlay panel framing the handle screw cap (matching step_8.png)
    const inlay = splineShape([
      [GX + 1.02, GY + 0.56],
      [GX + 0.35, GY + 1.18],
      [GX - 0.58, GY + 1.05],
      [GX - 1.38, GY - 0.15],
      [GX - 1.45, GY - 1.20],
      [GX - 0.48, GY - 1.48],
      [GX + 0.70, GY - 1.12],
      [GX + 1.18, GY - 0.32],
    ]);
    const capHole = new T.Path();
    capHole.absarc(GX, GY, 0.68, 0, Math.PI * 2, true);
    inlay.holes.push(capHole);
    const inlayGeo = extrude(inlay, 0.10, 0.045, 50);
    mesh(g, inlayGeo, MAT.charcoal(), [0, 0, -BODY_HALF + 0.01]);
  })();

  // Ghost of the rod and first stripping guide, for context outside Drag Demo
  const ghostGroup = new T.Group();
  ghostGroup.name = 'ghostRodContext';
  root.add(ghostGroup);
  (function () {
    const ghost = new T.MeshStandardMaterial({ color: 0x8c949c, transparent: true, opacity: 0.14, roughness: 0.6, depthWrite: false });
    const m = new T.Mesh(cylX(0.5, -5.5, 75, 48), ghost);
    m.position.set(0, 8.8, 0); ghostGroup.add(m); m.userData.ghost = true;
    const gm = new T.MeshStandardMaterial({ color: 0x8c949c, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.45, depthWrite: false });
    const ringG = new T.TorusGeometry(1.0, 0.08, 12, 64); ringG.rotateY(Math.PI / 2);
    const gr = new T.Mesh(ringG, gm); gr.position.set(GUIDE_X, GUIDE_Y, 0); ghostGroup.add(gr); gr.userData.ghost = true;
    [-1, 1].forEach((k) => {
      const leg = new T.Mesh(rodBetween([GUIDE_X, GUIDE_Y + 1.0, k * 0.15], [GUIDE_X - 1.4 * k, 8.4, k * 0.4], 0.05, 0.05), gm);
      ghostGroup.add(leg); leg.userData.ghost = true;
    });
  })();

  g = def('guard', root, {
    n: 'Rear guard', g: 'body', shell: true, ex: [-3.6, -2.4, 0], pin: [-4.4, -0.3, 0.8],
    t: 'A sculpted bright satin-silver cover over the back of the body. It takes the knocks when the reel is put down on rocks or a deck.',
  });
  (function () {
    const s = new T.Shape();
    const out = new T.CatmullRomCurve3(
      [[-3.0, 2.25], [-3.9, 1.5], [-4.5, 0.3], [-4.7, -0.8], [-4.2, -1.55], [-3.0, -1.85], [-1.7, -1.85], [-0.95, -1.5]].map((p) => new T.Vector3(p[0], p[1], 0)),
      false,
      'centripetal'
    ).getPoints(80);
    out.forEach((v, k) => { if (k) s.lineTo(v.x, v.y); else s.moveTo(v.x, v.y); });
    s.lineTo(-1.25, -1.2); s.absarc(GX, GY, BODY_R - 0.08, -1.41, 2.3, true); s.closePath();
    mesh(g, extrude(s, 1.66, 0.26, 60), MAT.silver());

    // Sculpted central vertical ridge/bevel crest down the outer spine of the rear guard (matching step_8.png)
    const spine = new T.Shape();
    const spineOut = new T.CatmullRomCurve3(
      [[-3.12, 2.18], [-4.02, 1.44], [-4.64, 0.28], [-4.84, -0.82], [-4.30, -1.60], [-3.05, -1.92], [-1.78, -1.90]].map((p) => new T.Vector3(p[0], p[1], 0)),
      false,
      'centripetal'
    ).getPoints(64);
    const spineIn = new T.CatmullRomCurve3(
      [[-1.78, -1.62], [-2.95, -1.62], [-3.98, -1.34], [-4.40, -0.72], [-4.22, 0.24], [-3.68, 1.24], [-2.95, 1.92]].map((p) => new T.Vector3(p[0], p[1], 0)),
      false,
      'centripetal'
    ).getPoints(64);
    spineOut.forEach((v, k) => { if (k) spine.lineTo(v.x, v.y); else spine.moveTo(v.x, v.y); });
    spineIn.forEach((v) => { spine.lineTo(v.x, v.y); });
    spine.closePath();
    mesh(g, extrude(spine, 0.42, 0.22, 55), MAT.silver());
  })();

  g = def('guardScrews', root, {
    n: 'Guard screws', g: 'body', ex: [-5.2, -3.0, 0], pin: [-4.72, -0.3, 0],
    t: 'Two screws that fix the rear guard to the body.', f: [['Quantity', '2']],
  });
  mesh(g, cylX(0.12, -4.74, -4.68, 24), MAT.black(), [0, -0.3, 0]);
  mesh(g, cylX(0.06, -4.68, -4.3, 16), MAT.steel(), [0, -0.3, 0]);
  mesh(g, cylX(0.12, -4.5, -4.44, 24), MAT.black(), [0, -1.2, 0]);
  mesh(g, cylX(0.06, -4.44, -4.1, 16), MAT.steel(), [0, -1.2, 0]);

  g = def('frontPlate', root, {
    n: 'Front retainer plate', g: 'body', shell: true, ex: [8.3, 0, 0], pin: [0.0, 1.2, 0],
    t: 'Bolts to the front of the body and holds the anti-reverse clutch and the front pinion bearing in place.',
  });
  mesh(g, ring('x', -0.3, 0.42, 1.2, 0.36, 96), MAT.black());
  for (let i = 0; i < 3; i++) {
    const pa = (i / 3) * Math.PI * 2 + 0.5;
    mesh(g, cylX(0.1, 0.05, 0.1, 16), MAT.steel(), [0, Math.cos(pa) * 0.98, Math.sin(pa) * 0.98]);
  }

  g = def('clutch', root, {
    n: 'Anti-reverse clutch', g: 'body', inside: true, ex: [6.9, 0, 0], pin: [0.35, 0.8, 0],
    t: 'A one-way roller bearing. Its rollers free-wheel when you wind in and jam instantly the other way, so the handle cannot turn backwards. This is the “+1” in the bearing count.',
    f: [['Type', 'Roller bearing']],
  });
  mesh(g, ring('x', 0.1, 0.52, 0.8, 0.5, 64), MAT.black());
  const clutchRollerTransforms = [];
  for (let i = 0; i < 8; i++) {
    const ra = (i / 8) * Math.PI * 2;
    clutchRollerTransforms.push({ pos: [0, Math.cos(ra) * 0.48, Math.sin(ra) * 0.48] });
  }
  mergedInstances(g, cylX(0.07, 0.14, 0.56, 16), clutchRollerTransforms, MAT.silver());

  g = def('sleeve', rotorSpin, {
    n: 'Clutch sleeve', g: 'body', inside: true, ex: [6.1, 0, 0], pin: [0.35, 0.4, 0],
    t: 'A hardened collar on the pinion that the clutch rollers grip. It turns with the rotor.',
  });
  mesh(g, ring('x', 0.08, 0.21, 0.4, 0.54, 48), MAT.silver());

  g = def('bearingPF', root, {
    n: 'Pinion bearing, front', g: 'body', inside: true, at: [-0.14, 0, 0], ex: [5.7, 0, 0], pin: [0, 0.55, 0],
    t: 'Supports the front of the pinion gear. Daiwa lists two stainless ball bearings on the pinion.',
  });
  bearing(g, 'x', 0.55, 0.22, 0.2);

  const PINION_TEETH = 10;
  g = def('pinion', rotorSpin, {
    n: 'Pinion gear', g: 'body', inside: true, ex: [2.2, 0, 0], pin: [-0.7, 0.36, 0.1],
    t: 'The drive gear spins this hollow gear and the rotor together. The main shaft slides through the bore with clearance. Move Cut to the end to see the gap.',
    f: [['Cutaway', 'Shaft slides inside the rotating pinion']],
  });
  const pinionBore = 0.155;
  mesh(g, latheX([
    [-1.62, pinionBore], [-1.62, 0.2], [-1.3, 0.2], [-1.3, 0.3],
    [-0.26, 0.3], [-0.26, 0.2], [1.53, 0.2], [1.53, pinionBore], [-1.62, pinionBore],
  ], 72), MAT.brass());
  const pinionTransforms = [];
  for (let k = 0; k < PINION_TEETH; k++) {
    const a = (k / PINION_TEETH) * Math.PI * 2;
    pinionTransforms.push({ pos: [-0.78, Math.cos(a) * 0.34, Math.sin(a) * 0.34], rot: [a + Math.PI / 2, 0.08, 0] });
  }
  mergedInstances(g, new T.BoxGeometry(1.0, 0.086, 0.1), pinionTransforms, MAT.brass());

  g = def('bearingPR', root, {
    n: 'Pinion bearing, rear', g: 'body', inside: true, at: [-1.45, 0, 0], ex: [0, 0, 0], pin: [0, 0.42, 0],
    t: 'Supports the back of the pinion gear inside the body.',
  });
  bearing(g, 'x', 0.42, 0.2, 0.2);

  g = def('shaft', osc, {
    n: 'Main shaft', g: 'body', inside: true, ex: [0, 0, 0], pin: [-2.1, 0.11, 0],
    t: 'Guides keep the shaft centred as it slides through the rotating pinion without touching it. The shaft translates with the spool, giving the wraps their alternating pitch.',
    f: [['Family', 'Airdrive shaft']],
  });
  mesh(g, cylX(0.11, -3.0, 6.0, 32), MAT.silver());
  mesh(g, cylX(0.09, 6.0, 6.36, 24), MAT.steel());

  const OX = -2.75;
  const OY = 0.2;
  const OSC_TEETH = 20;
  const oscGearAngle = Math.atan2(OY - GY, OX - GX);
  const gearSpacing = Math.hypot(OX - GX, OY - GY);
  const oscPitchRadius = gearSpacing / (1 + OSC_RATIO);
  const driveOscPitchRadius = gearSpacing - oscPitchRadius;

  g = def('gear', handleSpin, {
    n: 'Drive gear', g: 'body', inside: true, ex: [0, 0, 2.6], pin: [0.95, 0.95, 0.7], v: [2.6, 1.15],
    t: 'The handle turns the large gear. Its face drives the pinion and rotor at the published ratio. A smaller gear on the same shaft turns the oscillation cam.',
    f: [['Rated ratio', '5.7 : 1'], ['Tooth profiles', 'Illustrative'], ['Support', '2 ball bearings']],
  });
  mesh(g, latheZ([[0.5, 0.22], [0.5, 1.5], [0.54, 1.55], [0.66, 1.55], [0.7, 1.5], [0.7, 0.22]], 128), MAT.silver());
  mesh(g, cylZ(0.22, -1.0, 1.02, 40), MAT.steel());
  mesh(g, cylZ(driveOscPitchRadius - 0.045, -0.76, -0.6, 48), MAT.brass());
  gearTeethZ(g, Math.round(PINION_TEETH * GEAR_RATIO), 1.38, 0.42, 0, new T.BoxGeometry(0.3, 0.072, 0.16), MAT.silver());
  gearTeethZ(g, Math.round(OSC_TEETH * OSC_RATIO), driveOscPitchRadius, -0.68, oscGearAngle - HANDLE_REST, new T.BoxGeometry(0.12, 0.12, 0.16), MAT.brass());

  g = def('bearingGA', root, {
    n: 'Drive gear bearing, plate side', g: 'body', inside: true, at: [GX, GY, 0.86], ex: [0, 0, 3.9], pin: [0, 0.48, 0],
    t: 'Sits in the side plate and carries the handle end of the drive gear.',
  });
  bearing(g, 'z', 0.48, 0.2);

  g = def('oring', root, {
    n: 'Side plate seal', g: 'body', inside: true, at: [GX, GY, 0], ex: [0, 0, 4.6], pin: [0, 1.62, 0.99],
    t: 'An O-ring between the side plate and the body that keeps water out of the gear box.',
  });
  mesh(g, torusZ(1.62, 0.04, 0.99), MAT.rubber());

  g = def('plate', root, {
    n: 'Side plate', g: 'body', shell: true, at: [GX, GY, 0], ex: [0, 0, 5.4], pin: [1.05, 0.9, 1.2], v: [2.9, 1.35],
    t: 'A large round Monocoque engine plate that screws directly into the body like a lid. It closes the gear box, supports the drive gear, and is framed by an anodized emerald-teal ring.',
  });
  (function () {
    mesh(g, latheZ([[1.0, 1.7], [1.12, 1.7], [1.17, 1.66], [1.19, 1.56], [1.19, 1.3], [1.22, 1.24], [1.25, 1.12], [1.3, 1.02], [1.33, 0.84], [1.39, 0.74], [1.47, 0.66], [1.5, 0.56], [1.5, 0.3]], 192), MAT.silver());
    // Conforming concentric-brushed front annular face with MQ MONOCOQUE BODY / LIGHT & TOUGH / HI SPEED 5.7:1 markings
    const faceGeo = latheZ([
      [1.200, 1.56], [1.200, 1.30], [1.230, 1.24], [1.260, 1.12],
      [1.310, 1.02], [1.340, 0.84], [1.400, 0.74],
    ], 160);
    const fPos = faceGeo.attributes.position;
    const fUv = faceGeo.attributes.uv;
    const maxR = 1.58;
    for (let i = 0; i < fPos.count; i++) {
      const vx = fPos.getX(i);
      const vy = fPos.getY(i);
      // Negate X in U to compensate for root.scale.z = -1 so arc lettering reads left-to-right
      fUv.setXY(i, 0.5 - vx / (2 * maxR), 0.5 + vy / (2 * maxR));
    }
    fUv.needsUpdate = true;
    mesh(g, faceGeo, texMat('mqPlate', {
      map: makeMqPlateTex(),
      metalness: 0.74,
      roughness: 0.24,
      clearcoat: 0.28,
      clearcoatRoughness: 0.18,
    }));
    mesh(g, torusZ(1.64, 0.075, 1.14), MAT.teal());
    mesh(g, torusZ(1.42, 0.012, 1.205), MAT.steel());
  })();

  g = def('bearingGB', root, {
    n: 'Drive gear bearing, body side', g: 'body', inside: true, at: [GX, GY, -0.9], ex: [0, 0, -1.5], pin: [0, 0.48, 0], v: GROUPS.osc.view,
    t: 'Sits in the closed side of the body and carries the far end of the drive gear.',
  });
  bearing(g, 'z', 0.48, 0.2);

  g = def('cap', root, {
    n: 'Handle screw cap', g: 'body', at: [GX, GY, 0], ex: [0, 0, -2.6], pin: [0, 0.4, -1.45], v: GROUPS.osc.view,
    t: 'Covers the unused end of the drive gear with a concentric-turned silver face and emerald-teal accent bezel. Swap it with the handle to switch between left- and right-hand winding.',
  });
  // Concentric lathe-turned silver cap body + bright chrome chamfered outer ring + recessed emerald-teal bezel (step_8.png)
  mesh(g, latheZ([
    [-BODY_HALF, 0.62], [-1.24, 0.61], [-1.32, 0.57], [-1.38, 0.50],
    [-1.42, 0.44], [-1.40, 0.39], [-1.44, 0.34], [-1.45, 0.16], [-1.455, 0],
  ], 128), MAT.silver());
  mesh(g, torusZ(0.54, 0.042, -1.33), MAT.chrome());
  mesh(g, torusZ(0.61, 0.032, -1.21), MAT.teal());

  /* --- Oscillation ------------------------------------------------------- */
  g = def('oscGear', root, {
    n: 'Oscillation gear', g: 'osc', inside: true, at: [OX, OY, 0], ex: [-0.6, -3.6, 0], pin: [0.6, 0.6, -0.6],
    t: 'The small gear on the drive shaft turns this cam around a fixed bearing. Its offset pin slides across the slot and moves the spool back and forth.',
    f: [['Modeled rate', `${OSC_RATIO} cycles per handle turn`], ['Modeled stroke', `${(STROKE * 20).toFixed(1)} mm end to end`]],
  });
  const oscSpin = new T.Group();
  g.add(oscSpin);
  mesh(oscSpin, ring('z', -0.76, 0.245, oscPitchRadius - 0.045, 0.16, 96), MAT.brass());
  gearTeethZ(oscSpin, OSC_TEETH, oscPitchRadius, -0.68, oscGearAngle + Math.PI / 2 + Math.PI / OSC_TEETH, new T.BoxGeometry(0.12, 0.12, 0.16), MAT.brass());
  mesh(oscSpin, cylZ(0.09, -0.6, -0.34, 20), MAT.steel(), [0, -STROKE, 0]);
  mesh(g, cylZ(0.12, -0.95, -0.5, 20), MAT.steel());
  const oscBearing = new T.Group();
  oscBearing.position.z = -0.68;
  g.add(oscBearing);
  bearing(oscBearing, 'z', 0.245, 0.16, 0.12);

  g = def('slider', osc, {
    n: 'Oscillation slider', g: 'osc', inside: true, ex: [-2.2, 0, 0], pin: [OX + STROKE, 0.6, -0.36],
    t: 'The cam pin rises and falls in this slot. Its sideways component pushes the slider and shaft along the spool axis. Watch the pin slow the spool at each reversal.',
  });
  (function () {
    const width = 0.26;
    const end = STROKE + 0.22;
    const opening = 0.112;
    const plateShape = poly([[-width, -end], [width, -end], [width, end], [-width, end]]);
    const slot = new T.Path();
    slot.moveTo(opening, -STROKE); slot.lineTo(opening, STROKE);
    slot.absarc(0, STROKE, opening, 0, Math.PI, false);
    slot.lineTo(-opening, -STROKE); slot.absarc(0, -STROKE, opening, Math.PI, Math.PI * 2, false);
    slot.closePath();
    plateShape.holes.push(slot);
    mesh(g, extrude(plateShape, 0.12, 0, 45), MAT.steel(), [OX + STROKE, OY, -0.42]);
  })();
  [-0.2, 0.2].forEach((x) => { mesh(g, new T.BoxGeometry(0.12, 0.38, 0.14), MAT.steel(), [OX + STROKE + x, 0, -0.34]); });
  mesh(g, new T.BoxGeometry(0.5, 0.42, 0.42), MAT.steel(), [OX + STROKE, 0, -0.08]);
  screwZ(g, [OX + STROKE, 0, 0.13], 1);

  g = def('rod', root, {
    n: 'Shaft and slider guides', g: 'osc', inside: true, ex: [-1.0, 0, -2.4], pin: [-2.0, -0.6, -0.18],
    t: 'Fixed guides keep the translating assembly straight. The rear shaft collar and the support at the rotor nut centre the shaft through the pinion.',
  });
  mesh(g, cylX(0.06, -3.4, -0.5, 16), MAT.silver(), [0, -0.6, -0.18]);
  mesh(g, ring('x', -1.90, 0.116, 0.245, 0.20, 48), MAT.steel());

  /* --- Handle ------------------------------------------------------------ */
  g = def('collar', handleSpin, {
    n: 'Handle collar', g: 'handle', ex: [0, 0, 6.4], pin: [0, 0.5, 1.6],
    t: 'A sealing collar between the handle and the side plate.',
  });
  mesh(g, ring('z', 1.5, 0.3, 0.5, 0.14, 48), MAT.black());

  g = def('handle', handleSpin, {
    n: 'Handle', g: 'handle', ex: [0, 0, 7.4], pin: [0, -3.3, 5.15],
    t: 'A machined swan-neck arm. It leaves the side plate sideways, bends and runs 55 mm out to the knob, so your hand turns well clear of the rotor and bail. It screws straight into the drive gear, so there is no play. The H in the model name marks the high-speed 5.7 : 1 ratio.',
    f: [['Length', '55 mm'], ['Gear ratio', '5.7 : 1'], ['Side', 'Swappable left / right']],
  });
  (function () {
    mesh(g, latheZ(curve([[1.64, 0.4], [1.72, 0.56], [1.9, 0.6], [2.06, 0.52], [2.16, 0.32], [2.18, 0]], 40), 96), MAT.silver());
    const arm = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 1.95), new T.Vector3(0, -0.12, 2.75), new T.Vector3(0, -0.65, 3.75),
      new T.Vector3(0, -1.75, 4.55), new T.Vector3(0, -3.3, 4.95), new T.Vector3(0, -ARM + 0.4, 5.15), new T.Vector3(0, -ARM, 5.2),
    ], false, 'centripetal');
    mesh(g, taperTube(arm, 140, 28, 0.34, 0.2), MAT.silver());
    mesh(g, new T.SphereGeometry(0.3, 40, 28), MAT.silver(), [0, -ARM, 5.25]);
    mesh(g, cylZ(0.1, 5.25, KB + 3.7, 24), MAT.steel(), [0, -ARM, 0]);
    mesh(g, latheZ(curve([[5.38, 0.3], [5.42, 0.42], [5.5, 0.47], [5.56, 0.45], [5.6, 0.36]], 24), 64), MAT.chrome(), [0, -ARM, 0]);
  })();

  g = def('knobBearingA', handleSpin, {
    n: 'Knob bearing, inner', g: 'handle', inside: true, at: [0, -ARM, KB + 0.45], ex: [0, 0, 9.2], pin: [0, 0.3, 0],
    t: 'One of two ball bearings the knob spins on, at the base of the knob.',
  });
  bearing(g, 'z', 0.3, 0.16);

  g = def('knob', handleSpin, {
    n: 'Handle knob', g: 'handle', shell: true, at: [0, -ARM, 0], ex: [0, 0, 10.2], pin: [0, 0.95, KB + 2.3],
    t: 'The round, high-density matte EVA foam knob grips securely when wet and turns on two bearings as your hand moves around the crank.',
    f: [['Style', 'Power Round Type EVA']],
  });
  mesh(g, latheZ(
    curve([
      [KB, 0.40], [KB + 0.25, 0.49], [KB + 0.70, 0.57], [KB + 1.20, 0.80],
      [KB + 1.90, 1.00], [KB + 2.70, 1.05], [KB + 3.33, 0.91], [KB + 3.75, 0.57],
    ], 72).concat([[KB + 3.75, 0.31], [KB, 0.31], [KB, 0.40]]),
    96
  ), MAT.eva());

  g = def('knobBearingB', handleSpin, {
    n: 'Knob bearing, outer', g: 'handle', inside: true, at: [0, -ARM, KB + 3.4], ex: [0, 0, 11.2], pin: [0, 0.3, 0],
    t: 'The second knob bearing, at the far end under the cap.',
  });
  bearing(g, 'z', 0.3, 0.16);

  g = def('knobScrew', handleSpin, {
    n: 'Knob screw', g: 'handle', inside: true, ex: [0, 0, 11.8], pin: [0.13, -ARM, KB + 3.72],
    t: 'Holds the knob on its axle. It sits under the knob cap.',
  });
  screwZ(g, [0, -ARM, KB + 3.66], 1);

  g = def('knobCap', handleSpin, {
    n: 'Knob cap', g: 'handle', at: [0, -ARM, 0], ex: [0, 0, 12.5], pin: [0.3, 0.3, KB + 3.84],
    t: 'A bright brushed-silver end cap with a polished chamfered rim that closes the knob. The two recessed holes take a pin tool for removal.',
  });
  // Bright brushed silver end cap with shiny chrome chamfered outer rim & two crisp recessed pin holes (matching step_47 & step_8)
  mesh(g, latheZ(curve([[KB + 3.72, 0.58], [KB + 3.78, 0.56], [KB + 3.83, 0.44], [KB + 3.855, 0.22], [KB + 3.86, 0]], 32), 96), MAT.silver());
  mesh(g, torusZ(0.55, 0.032, KB + 3.77), MAT.chrome());
  mesh(g, cylZ(0.058, KB + 3.80, KB + 3.865, 24), MAT.black(), [0.26, 0, 0]);
  mesh(g, cylZ(0.058, KB + 3.80, KB + 3.865, 24), MAT.black(), [-0.26, 0, 0]);
  mesh(g, torusZ(0.064, 0.012, KB + 3.852), MAT.chrome(), [0.26, 0, 0]);
  mesh(g, torusZ(0.064, 0.012, KB + 3.852), MAT.chrome(), [-0.26, 0, 0]);

  /* --- Explode axes & finalization --------------------------------------- */
  const axes = new T.Group();
  root.add(axes);
  (function () {
    function dashed(a, b) {
      const geo = new T.BufferGeometry().setFromPoints([new T.Vector3(a[0], a[1], a[2]), new T.Vector3(b[0], b[1], b[2])]);
      const l = new T.Line(geo, new T.LineDashedMaterial({ color: 0x13a6a6, dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0 }));
      l.computeLineDistances();
      axes.add(l);
    }
    const kx = GX + Math.sin(HANDLE_REST) * ARM;
    const ky = GY - Math.cos(HANDLE_REST) * ARM;
    dashed([-6.5, 0, 0], [28.5, 0, 0]);
    dashed([GX, GY, -4.4], [GX, GY, KB + 14]);
    dashed([kx, ky, KB + 4], [kx, ky, KB + 14]);
  })();

  ORDER.sort((a, b) => GROUP_ORDER.indexOf(INFO[a].group) - GROUP_ORDER.indexOf(INFO[b].group));
  const pickables = finalizeParts({ order: ORDER, parts: P, info: INFO, root });

  // Prepare strip-down offsets and felt compression pivots
  const STEP_OF = {};
  STRIP_STEPS.forEach((st, k) => { st.p.forEach((id) => { STEP_OF[id] = k; }); });
  ORDER.forEach((id) => {
    const p = P[id];
    p.st = 0;
    p.out = 0;
    p.sx = STRIP_EX[id] ? new T.Vector3().fromArray(STRIP_EX[id]) : p.ex.clone().multiplyScalar(0.55);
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
