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
  makeStellaBodyPlateTex,
  makeStellaDragMedallionTex,
  makeStellaRotorDecalTex,
  makeStellaSpoolSkirtTex,
} from '../engine/textures.js';

// Official 2025/2026 Shimano Stella SW 20000PG (SW-D) specifications in true 1:1 centimetre scale:
// - 4.4:1 Power Gear, 104 cm/turn -> full pack radius = 104 / (2*pi*4.4) = 3.76 cm (~75.2 mm diameter)
// - 30 kgf max drag (XX-Tough Drag + HeatSink Spool), 905 g, 13+1 bearings, 300 m PE 10 braid
export const STELLA_SPEC = {
  id: 'stella-sw-20000',
  gearRatio: 4.4,
  oscRatio: 0.34, // InfinityLoop ultra-slow oscillation
  gx: -2.15,
  gy: 1.05,
  kb: 7.1,
  arm: 7.8,
  handleRest: 0.58,
  rotorRest: Math.PI / 2,
  stroke: 1.12,
  bodyR: 2.85,
  bodyHalf: 1.62,
  guideX: 84,
  guideY: 8.6,
  rx: 5.05,
  ry: 4.68,
  wireR: 5.9,
  rollerTilt: 0.72,
  rollerRadius: 0.28,
  groove: 0.28 + 0.05,
  bailOpen: -2.92,
  dragTeeth: 24,
  lineCap: 300,
  lineStart: 260,
  lineR0: 2.48,
  lineRFull: 104 / (2 * Math.PI * 4.4),
  packX: 6.22,
  packLen: 2.28,
  lipX: 7.72,
  lipRadius: 3.92,
  wrapTipX: 6.85,
  rodOriginX: 11.2,
  rodOriginY: 12.1,
  braidSectionM: 10,
  braidColors: [0xf1d72a, 0x2b78f0, 0x2fbf5a, 0x8a52d8, 0xe23b3b],
  braidNames: ['yellow', 'blue', 'green', 'purple', 'red'],
};

export const STELLA_GROUPS = {
  spool:  { label: 'Spool and XX-Tough drag', view: [2.05, 1.2] },
  rotor:  { label: 'SW Rotor and bail',       view: [2.4, 1.1] },
  body:   { label: 'Hagane body and gears',   view: [2.75, 1.25] },
  osc:    { label: 'InfinityLoop oscillation', view: [0.6, 1.3] },
  handle: { label: 'Power handle',            view: [2.85, 1.35] },
};

const GROUP_ORDER = ['spool', 'rotor', 'body', 'osc', 'handle'];

export const STELLA_STRIP_STEPS = [
  { t: 'Oversized XX-Tough drag knob', v: [2.2, 1.3], p: ['dragKnob', 'dragSeal'],
    d: '25% wider sculpted knob with heavy X-Protect gasket. Compresses the 30 kgf XX-Tough Drag stack smoothly even with wet gloves.' },
  { t: 'XX-Tough carbon drag stack', v: [2.2, 1.3], p: ['clip', 'wTop', 'felt1', 'wEar', 'felt2', 'wKey', 'felt3'],
    d: 'Expanded 4× surface area carbon-weave and stainless washers engineered to hold steady under 30 kgf pelagic tuna runs.' },
  { t: 'AR-C HeatSink spool & supports', v: [2.3, 1.3], p: ['spool', 'spoolBearing', 'click', 'shims'],
    d: 'Barrier-coated AR-C spool with integrated aluminum HeatSink panel that draws friction heat away from the PE 10 braid.' },
  { t: 'SW bail, roller & Anti-Twist Fin', v: [2.5, 1.2], p: ['holderScrew', 'holder', 'wire', 'leverScrew', 'lever', 'collarA', 'collarB', 'roller', 'rollerBearing', 'spring'],
    d: 'Heavy-duty titanium SW bail wire, dual-bearing gold line roller, and polymer Anti-Twist Fin that prevents slack loops after casting poppers.' },
  { t: 'Rotor nut & InfinityDrive support', v: [2.3, 1.35], p: ['nutLock', 'nut'],
    d: 'High-torque rotor nut with low-friction bushing supporting the main shaft cleanly without rubbing inside the pinion.' },
  { t: 'High-rigidity SW Rotor', v: [2.4, 1.35], p: ['rotor', 'friction'],
    d: 'Cold-forged aluminum SW Rotor eliminates arm flex when stopping 100 kg bluefin tuna on topwater tackle.' },
  { t: 'Forged power handle & ball knob', v: [2.85, 1.4], p: ['collar', 'handle', 'knobCap', 'knobScrew', 'knobBearingB', 'knob', 'knobBearingA'],
    d: '78 mm cold-forged power arm with an oversized machined two-tone fighting knob on twin S-ARB bearings and IPX8 knob seal.' },
  { t: 'X-Protect anti-reverse clutch', v: [2.4, 1.35], p: ['frontPlate', 'clutch', 'sleeve', 'bearingPF'],
    d: 'Labyrinth water-repellent X-Protect seals guard the heavy roller clutch and front S-ARB pinion bearing against breaking waves.' },
  { t: 'Hagane IPX8 body housing', v: [2.95, 1.3], p: ['guardScrews', 'guard', 'cap', 'plate', 'oring', 'bearingGA'],
    d: 'Rigid cold-forged aluminum Hagane Body with X-Shield perimeter gaskets rated for full saltwater immersion.' },
  { t: 'InfinityXross Hagane drive gear', v: [2.95, 1.25], p: ['gear', 'bearingGB'],
    d: 'Wider-tooth InfinityXross cold-forged drive gear (4.4 : 1 PG) spreads extreme load across twice the tooth contact zone.' },
  { t: 'InfinityDrive shaft & InfinityLoop', v: [2.6, 1.25], p: ['slider', 'rod', 'oscGear', 'shaft', 'pinion', 'bearingPR'],
    d: 'Low-friction InfinityDrive main shaft driven by ultra-slow InfinityLoop oscillation for dense, long-casting parallel braid lay.' },
];

export const STELLA_STRIP_EX = {
  shaft: [12.5, 0, 0],
  bearingPR: [6.0, 0, 0],
  pinion: [8.8, 0, 0],
  gear: [0, 0, 4.4],
  slider: [-1.6, 0, -3.5],
  rod: [-1.8, 0, -4.2],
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

// Pelagic offshore Tuna Casting pull profiles (in kgf, matched to 30 kgf Stella SW 20000PG!)
export const STELLA_FISH = {
  yellowfin: {
    name: 'Yellowfin tuna',
    bursts: [
      [0.15, 1.7, 13.8],
      [2.2, 1.6, 15.5],
      [4.2, 1.4, 12.2],
      [6.0, 1.1, 8.6],
    ],
  },
  bluefin: {
    name: 'Bluefin tuna',
    bursts: [
      [0.15, 2.0, 22.8],
      [2.5, 1.9, 26.2],
      [4.9, 1.7, 21.4],
      [7.0, 1.3, 15.8],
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
  f.end += 0.7;
});

export function buildStellaSW20000(scene) {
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
  function uvFaceDiscZ(r, seg) {
    const geo = new T.CircleGeometry(r, seg || 96);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    return geo;
  }
  function stellaSpoolSkirtCyl(r, xStart, xEnd, seg) {
    const geo = new T.CylinderGeometry(r, r, xEnd - xStart, seg || 128, 1, true);
    geo.rotateZ(-Math.PI / 2);
    geo.translate((xStart + xEnd) / 2, 0, 0);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, 1 - uv.getX(i));
      uv.setY(i, 1 - uv.getY(i));
    }
    return geo;
  }

  /* --- Spool and 30 kg XX-Tough Drag ------------------------------------ */
  let g = def('dragKnob', osc, {
    n: 'XX-Tough drag knob', g: 'spool', ex: [22.0, 0, 0], pin: [8.8, 2.2, 0],
    t: '25% wider sculpted midnight-navy & champagne-gold drag knob built for wet offshore gloves. Smoothly dials up to 30 kgf of stopping power.',
    f: [['Max drag', '30 kgf (66 lbs)'], ['System', 'XX-Tough Drag']],
  });
  // Large heavy-duty scalloped knob body with champagne-gold perimeter chamfer
  mesh(g, latheX([
    [7.48, 0.28], [7.48, 2.02], [7.78, 2.18], [8.32, 2.18], [8.58, 1.98], [8.76, 1.65], [8.82, 0],
  ], 96), MAT.stellaNavy());
  mesh(g, torusX(2.04, 0.11, 8.38), MAT.stellaGold());
  mesh(g, torusX(1.70, 0.06, 8.75), MAT.stellaGold());
  // Twin ergonomic raised grip wings across the knob face
  mesh(g, extrude(poly([[-0.42, -2.02], [0.42, -2.02], [0.42, 2.02], [-0.42, 2.02]]), 0.42, 0.10, 48).rotateY(Math.PI / 2), MAT.stellaNavy(), [8.42, 0, 0]);
  mesh(g, cylX(0.55, 8.28, 8.84, 36), MAT.stellaGold());
  // Engraved "STELLA · 30kg XX-TOUGH" center medallion
  mesh(g, uvFaceDiscX(1.48, 96), new T.MeshPhysicalMaterial({
    map: makeStellaDragMedallionTex(),
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.55,
    side: T.DoubleSide,
  }), [8.84, 0, 0]);
  // Radial grip flutes around outer skirt
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    mesh(g, cylX(0.085, 7.66, 8.34, 12), MAT.stellaGold(), [0, Math.cos(a) * 2.15, Math.sin(a) * 2.15]);
  }

  g = def('dragSeal', osc, {
    n: 'X-Protect drag seal', g: 'spool', inside: true, ex: [19.4, 0, 0], pin: [7.42, 2.0, 0],
    t: 'IPX8-class rubber lip seal under the drag knob keeps breaking saltwater out of the XX-Tough carbon drag chamber.',
  });
  mesh(g, ring('x', 7.36, 1.56, 2.04, 0.14, 80), MAT.rubber());

  g = def('clip', osc, {
    n: 'Drag retainer clip', g: 'spool', inside: true, ex: [17.4, 0, 0], pin: [7.28, 1.92, 0],
    t: 'Heavy spring-steel octagonal retaining clip locking the expanded XX-Tough drag stack inside the deep 20000 spool.',
  });
  mesh(g, torusX(1.94, 0.055, 7.26), MAT.steel());

  // Expanded XX-Tough Drag Washer Stack (large diameter carbon & stainless plates!)
  const wR = 1.90;
  g = def('wTop', osc, {
    n: 'XX-Tough keyed top washer', g: 'spool', inside: true, ex: [16.0, 0, 0], pin: [7.12, wR, 0],
    t: 'Heavy stainless keyed pressure plate distributing knob load evenly across the enlarged carbon drag surface.',
  });
  mesh(g, ring('x', 7.04, 0.54, wR, 0.14, 80), MAT.steel());

  g = def('felt1', osc, {
    n: 'XX-Tough carbon washer 1', g: 'spool', inside: true, ex: [14.8, 0, 0], pin: [6.88, wR, 0],
    t: 'High-heat abrasion-resistant carbon-weave drag washer — part of the 4× surface area XX-Tough Drag stack.',
  });
  mesh(g, ring('x', 6.80, 0.58, wR - 0.03, 0.20, 80), MAT.stellaCarbon());

  g = def('wEar', osc, {
    n: 'XX-Tough eared washer', g: 'spool', inside: true, ex: [13.5, 0, 0], pin: [6.64, wR, 0],
    t: 'Two-tab stainless eared plate locked to the spool bore, shearing against both flanking carbon washers during 25+ kgf tuna runs.',
  });
  mesh(g, ring('x', 6.56, 0.54, wR, 0.16, 80), MAT.steel());
  mesh(g, new T.BoxGeometry(0.16, 0.34, 0.26), MAT.steel(), [6.64, wR + 0.08, 0]);
  mesh(g, new T.BoxGeometry(0.16, 0.34, 0.26), MAT.steel(), [6.64, -(wR + 0.08), 0]);

  g = def('felt2', osc, {
    n: 'XX-Tough carbon washer 2', g: 'spool', inside: true, ex: [12.3, 0, 0], pin: [6.36, wR, 0],
    t: 'Center carbon-weave drag disc dissipating extreme friction heat into the HeatSink spool chamber.',
  });
  mesh(g, ring('x', 6.30, 0.58, wR - 0.03, 0.20, 80), MAT.stellaCarbon());

  g = def('wKey', osc, {
    n: 'XX-Tough keyed washer', g: 'spool', inside: true, ex: [11.1, 0, 0], pin: [6.10, wR, 0],
    t: 'Lower keyed stainless washer fixed to the main shaft flats.',
  });
  mesh(g, ring('x', 6.06, 0.54, wR, 0.16, 80), MAT.steel());

  g = def('felt3', osc, {
    n: 'XX-Tough carbon washer 3', g: 'spool', inside: true, ex: [9.9, 0, 0], pin: [5.86, wR, 0],
    t: 'Bottom carbon-weave drag washer mated directly above the HeatSink thermal insulator.',
  });
  mesh(g, ring('x', 5.80, 0.58, wR - 0.03, 0.20, 80), MAT.stellaCarbon());

  // Massive 20000-class AR-C Barrier-Coated Spool + integrated HeatSink Panel!
  g = def('spool', osc, {
    n: 'AR-C HeatSink 20000 spool', g: 'spool', shell: true, ex: [8.4, 0, 0], pin: [6.2, 3.92, 0],
    t: 'Cold-forged deep-capacity 20000PG spool with barrier-coated champagne-gold AR-C lip, midnight-navy ported skirt, and integrated aluminum HeatSink panel that cuts thermal drag loss by ~30%.',
    f: [['Capacity (PE 10)', '300 m'], ['Capacity (PE 8)', '370 m'], ['Retrieve / turn', '104 cm'], ['Thermal', 'HeatSink Spool']],
  });
  // Main deep arbor + inner drag housing wall
  mesh(g, latheX([
    [3.20, 3.84], [3.20, 3.55], [4.95, 3.55], [4.95, 2.48], [5.08, 2.48],
    [7.36, 2.48], [7.46, 3.74], [7.72, 3.92], [7.88, 3.84], [7.88, 3.56],
    [7.48, 3.38], [7.48, 2.02], [5.68, 2.02], [5.68, 0.96], [4.86, 0.96],
    [4.86, 3.36], [3.20, 3.36], [3.20, 3.84],
  ], 128), MAT.stellaNavy());
  // Iconic champagne-gold angled AR-C casting lip
  mesh(g, latheX([
    [7.36, 3.68], [7.68, 3.94], [7.86, 3.92], [7.94, 3.78], [7.84, 3.58], [7.48, 3.44], [7.36, 3.68],
  ], 128), MAT.stellaGold());
  // Textured midnight-navy & gold ported spool skirt sleeve
  mesh(g, stellaSpoolSkirtCyl(3.875, 3.24, 5.00, 128), new T.MeshPhysicalMaterial({
    map: makeStellaSpoolSkirtTex(),
    metalness: 0.78,
    roughness: 0.24,
    clearcoat: 0.55,
    side: T.DoubleSide,
  }));
  // Champagne-gold machined skirt bevel rings + upper arbor accent ring
  mesh(g, torusX(3.87, 0.06, 5.02), MAT.stellaGold());
  mesh(g, torusX(3.85, 0.06, 3.22), MAT.stellaGold());
  // Visible silver-aluminum HeatSink Spool thermal fin panel inside the lower skirt
  mesh(g, ring('x', 3.45, 2.10, 3.25, 0.34, 96), MAT.stellaHeatSink());
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    mesh(g, new T.BoxGeometry(0.42, 0.14, 0.52), MAT.stellaHeatSink(), [3.62, Math.cos(a) * 2.68, Math.sin(a) * 2.68]);
  }
  // Line clip in gold
  mesh(g, new T.BoxGeometry(0.46, 0.34, 0.16), MAT.stellaGold(), [4.1, 3.92, 0]);

  g = def('spoolBearing', osc, {
    n: 'Spool S-ARB bearings', g: 'spool', inside: true, at: [5.45, 0, 0], ex: [6.5, 0, 0], pin: [0, 0.92, 0],
    t: 'Twin shielded anti-rust S-ARB ball bearings keep spool rotation silky even under 30 kgf drag pressure.',
  });
  bearing(g, 'x', 0.92, 0.44);

  g = def('click', osc, {
    n: 'Offshore drag clicker gear', g: 'spool', inside: true, ex: [5.2, 0, 0], pin: [4.55, 1.38, 0],
    t: '24-tooth heavy stainless drag sound ratchet delivering the unmistakable high-pitched Stella SW scream.',
  });
  mesh(g, ring('x', 4.46, 0.48, 1.36, 0.18, 96), MAT.stellaGold());
  for (let i = 0; i < DRAG_TEETH; i++) {
    const a = (i / DRAG_TEETH) * Math.PI * 2;
    mesh(g, new T.BoxGeometry(0.18, 0.14, 0.12), MAT.steel(), [4.55, Math.cos(a) * 1.40, Math.sin(a) * 1.40]);
  }

  g = def('shims', osc, {
    n: 'Spool adjustment washers', g: 'spool', inside: true, ex: [4.2, 0, 0], pin: [4.28, 0.72, 0],
    t: 'Precision spacing shims that tune the InfinityLoop line-lay taper across the spool.',
  });
  mesh(g, ring('x', 4.24, 0.42, 0.74, 0.10, 64), MAT.stellaDeepGold());

  /* --- SW Rotor, Bail & Anti-Twist Fin ----------------------------------- */
  g = def('nutLock', rotorSpin, {
    n: 'Rotor nut lock plate', g: 'rotor', inside: true, ex: [6.8, 0, 0], pin: [3.92, 0.98, 0],
    t: 'Anti-loosening retainer plate and screw securing the rotor nut under heavy cranking loads.',
  });
  mesh(g, ring('x', 3.84, 0.56, 1.02, 0.14, 48), MAT.stellaGold());

  g = def('nut', rotorSpin, {
    n: 'InfinityDrive rotor nut', g: 'rotor', inside: true, ex: [5.6, 0, 0], pin: [3.55, 0.98, 0],
    t: 'Heavy hex rotor nut housing the low-friction InfinityDrive main-shaft support bushing.',
  });
  mesh(g, cylX(0.95, 3.24, 3.82, 6), MAT.stellaDeepGold());
  const nutB = new T.Group();
  nutB.position.set(3.54, 0, 0);
  g.add(nutB);
  bearing(nutB, 'x', 0.72, 0.42, 0.36);

  g = def('rotor', rotorSpin, {
    n: 'High-rigidity SW Rotor', g: 'rotor', shell: true, ex: [3.8, 0, 0], pin: [3.3, 4.7, 0],
    t: 'Cold-forged aluminum SW Rotor in deep midnight navy with champagne-gold inlays — zero twist under 30 kgf tuna drag.',
  });
  // Rotor central hub
  mesh(g, latheX([
    [1.62, 1.15], [1.62, 3.92], [2.25, 4.38], [2.98, 4.38], [3.08, 4.18],
    [3.08, 3.88], [2.10, 3.88], [2.10, 1.48], [1.62, 1.15],
  ], 96), MAT.stellaNavy());
  mesh(g, torusX(4.36, 0.08, 2.60), MAT.stellaGold());

  // Twin beefy swept SW rotor arms (roller side + counterweight side)
  [-1, 1].forEach((side) => {
    const armCurve = new T.CatmullRomCurve3([
      new T.Vector3(2.25, side * 4.22, 0),
      new T.Vector3(3.15, side * 4.55, side * 0.25),
      new T.Vector3(4.35, side * 4.74, side * 0.18),
      new T.Vector3(5.05, side * 4.68, 0),
    ]);
    mesh(g, taperTube(armCurve, 44, 24, 0.62, 0.46), MAT.stellaNavy());
    // Gold accent rib along outer arm cheek
    const trimCurve = new T.CatmullRomCurve3([
      new T.Vector3(2.55, side * 4.42, 0),
      new T.Vector3(3.65, side * 4.78, side * 0.24),
      new T.Vector3(4.78, side * 4.86, 0),
    ]);
    mesh(g, taperTube(trimCurve, 28, 14, 0.10, 0.08), MAT.stellaGold());
    // Decal badge ("SW 20000PG")
    const decalMat = new T.MeshPhysicalMaterial({ map: makeStellaRotorDecalTex(), metalness: 0.35, roughness: 0.28, transparent: true, side: T.DoubleSide, depthWrite: false });
    const decal = new T.Mesh(new T.PlaneGeometry(2.4, 0.6), decalMat);
    decal.position.set(3.55, side * 4.98, side * 0.46);
    decal.rotation.x = side > 0 ? -Math.PI * 0.42 : Math.PI * 0.42;
    g.add(decal);
  });

  g = def('friction', root, {
    n: 'Bail-trip friction ring', g: 'rotor', inside: true, ex: [2.2, 0, 0], pin: [1.55, 2.35, 0],
    t: 'Heavy elastomeric friction ring that prevents accidental bail closure during violent 150 g popper casts.',
  });
  mesh(g, ring('x', 1.46, 1.98, 2.34, 0.24, 72), MAT.rubber());

  // Bail Pivot Assembly (rotates open on cast!)
  const bailPivot = new T.Group();
  bailPivot.position.set(RX, RY, 0);
  rotorSpin.add(bailPivot);

  g = def('holder', bailPivot, {
    n: 'SW bail arm', g: 'rotor', ex: [4.8, 1.6, 0], pin: [0, 0.4, 0],
    t: 'Forged heavy-duty bail arm carrying the titanium bail wire, gold line roller, and Anti-Twist Fin.',
  });
  mesh(g, cylX(0.46, -0.35, 0.35, 32), MAT.stellaNavy());
  mesh(g, torusX(0.46, 0.05, 0.32), MAT.stellaGold());
  // Signature 2026 Stella SW Anti-Twist Fin sculpted right under the roller!
  mesh(g, new T.BoxGeometry(0.55, 0.48, 0.14), MAT.rubber(), [0.16, -0.58, 0.06]);

  g = def('holderScrew', bailPivot, {
    n: 'Bail arm screw', g: 'rotor', ex: [5.5, 1.9, 0], pin: [0.38, 0, 0],
    t: 'Stainless titanium-coated bolt locking the bail arm to the rotor.',
  });
  mesh(g, cylX(0.18, 0.32, 0.44, 24), MAT.stellaGold());

  g = def('wire', bailPivot, {
    n: 'One-piece titanium SW bail wire', g: 'rotor', ex: [5.8, 0.5, 0], pin: [1.5, -RY, WIRE_R],
    t: 'Seamless oversized one-piece titanium bail wire that guides thick PE 10 braid onto the roller with zero snag.',
  });
  const wireCurve = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0.28),
    new T.Vector3(0.95, -0.55, 2.35),
    new T.Vector3(1.55, -RY * 0.55, 4.75),
    new T.Vector3(1.42, -RY, WIRE_R),
    new T.Vector3(0.95, -RY * 1.55, 4.45),
    new T.Vector3(0.32, -RY * 2.0, 0.32),
  ]);
  mesh(g, taperTube(wireCurve, 64, 18, 0.15, 0.14), MAT.chrome());

  const rollerSpin = new T.Group();
  rollerSpin.rotation.x = ROLLER_TILT;
  bailPivot.add(rollerSpin);

  g = def('roller', rollerSpin, {
    n: 'X-Protect DLC line roller', g: 'rotor', ex: [6.4, 2.1, 0], pin: [0, 0.35, 0],
    t: 'Champagne-gold diamond-like-carbon (DLC) coated line roller spinning on sealed S-ARB bearings to defeat PE 10 friction.',
  });
  mesh(g, latheX([
    [-0.22, 0.34], [-0.08, ROLLER_RADIUS], [0.08, ROLLER_RADIUS], [0.22, 0.34],
  ], 48), MAT.stellaGold());

  g = def('rollerBearing', rollerSpin, {
    n: 'Line roller S-ARB bearings', g: 'rotor', inside: true, ex: [6.8, 2.4, 0], pin: [0, 0.25, 0],
    t: 'Sealed S-ARB bearings inside the roller keep heavy braid gliding freely under 25+ kgf tuna load.',
  });
  bearing(g, 'x', 0.24, 0.11);

  g = def('collarA', bailPivot, {
    n: 'Roller collar A', g: 'rotor', inside: true, ex: [6.2, 2.2, 0.3], pin: [0.18, 0.2, 0.2],
    t: 'X-Protect labyrinth washer sealing the outer roller face.',
  });
  mesh(g, ring('x', 0.22, 0.12, 0.30, 0.08, 36), MAT.rubber());

  g = def('collarB', bailPivot, {
    n: 'Roller collar B', g: 'rotor', inside: true, ex: [6.2, 2.2, -0.3], pin: [-0.18, 0.2, -0.2],
    t: 'Inner sealing collar isolating the roller bearings from salt spray.',
  });
  mesh(g, ring('x', -0.30, 0.12, 0.30, 0.08, 36), MAT.rubber());

  g = def('lever', rotorSpin, {
    n: 'Bail trip lever', g: 'rotor', inside: true, ex: [4.2, 1.4, -0.6], pin: [3.2, 4.3, -0.4],
    t: 'Heavy stainless kick lever that snaps the SW bail closed when you crank after casting a popper.',
  });
  mesh(g, rodBetween([2.1, 3.8, -0.35], [4.6, 4.5, -0.2], 0.11, 0.11), MAT.steel());

  g = def('leverScrew', rotorSpin, {
    n: 'Trip lever pivot', g: 'rotor', inside: true, ex: [4.4, 1.6, -0.7], pin: [4.6, 4.5, -0.3],
    t: 'Stainless shoulder pin pivoting the bail trip lever.',
  });
  mesh(g, cylZ(0.10, -0.45, -0.05, 18), MAT.steel(), [4.6, 4.5, 0]);

  g = def('spring', rotorSpin, {
    n: 'Bail compression spring', g: 'rotor', inside: true, ex: [4.0, -1.6, 0], pin: [3.4, -4.4, 0],
    t: 'High-tension coil spring snapping the bail decisively open or shut.',
  });
  mesh(g, cylX(0.14, 2.5, 4.5, 18), MAT.steel(), [0, -4.55, 0]);

  /* --- Hagane Body, X-Protect & InfinityXross Gears ---------------------- */
  g = def('frontPlate', root, {
    n: 'X-Protect front labyrinth', g: 'body', inside: true, ex: [2.6, 0, 0], pin: [1.35, 1.35, 0],
    t: 'Triple-lip water-repellent X-Protect seal blocking seawater from entering the roller clutch.',
  });
  mesh(g, ring('x', 1.24, 0.78, 1.42, 0.22, 64), MAT.stellaGold());

  g = def('clutch', root, {
    n: 'One-way anti-reverse clutch', g: 'body', inside: true, ex: [1.8, 0, 0], pin: [0.82, 1.25, 0],
    t: 'Zero-backplay heavy roller clutch locking instantly when you set hooks into a charging tuna.',
  });
  mesh(g, ring('x', 0.45, 0.68, 1.28, 0.72, 64), MAT.steel());

  g = def('sleeve', root, {
    n: 'Clutch inner sleeve', g: 'body', inside: true, ex: [2.0, 0, 0], pin: [0.82, 0.68, 0],
    t: 'Hardened precision sleeve riding on the pinion inside the roller clutch.',
  });
  mesh(g, ring('x', 0.48, 0.52, 0.68, 0.68, 48), MAT.chrome());

  g = def('bearingPF', root, {
    n: 'Pinion front S-ARB bearing', g: 'body', inside: true, at: [0.15, 0, 0], ex: [1.2, 0, 0], pin: [0, 1.05, 0],
    t: 'Oversized X-Ship front pinion bearing keeping gear mesh rock-solid under extreme drag.',
  });
  bearing(g, 'x', 1.05, 0.52);

  g = def('bearingPR', root, {
    n: 'Pinion rear S-ARB bearing', g: 'body', inside: true, at: [-1.45, 0, 0], ex: [-1.8, 0, 0], pin: [0, 0.92, 0],
    t: 'Rear X-Ship pinion support bearing stabilizing both ends of the InfinityDrive pinion.',
  });
  bearing(g, 'x', 0.92, 0.46);

  // Cold-forged Midnight Navy Hagane Body + Heavy Offshore Reel Foot!
  g = def('body', root, {
    n: 'Cold-forged Hagane Body', g: 'body', shell: true, ex: [0, 0, 0], pin: [-2.8, 2.2, 0],
    t: 'Ultra-rigid cold-forged aluminum Hagane Body in abyssal midnight navy with champagne-gold trim and IPX8 X-Shield sealing.',
    f: [['Material', 'Cold-forged Hagane aluminum'], ['Weight (reel)', '905 g'], ['Sealing', 'IPX8 X-Shield / X-Protect']],
  });
  // Main cylindrical gearbox housing
  mesh(g, cylZ(BODY_R, -BODY_HALF, BODY_HALF, 96), MAT.stellaNavy(), [GX, GY, 0]);
  // Forward pinion nose turret
  mesh(g, latheX([
    [-1.4, 1.65], [0.4, 1.58], [1.45, 1.48], [1.55, 1.32], [1.55, 0.85], [-1.4, 0.85],
  ], 72), MAT.stellaNavy());
  // Swept heavy-duty reel stem rising cleanly to the reel foot at y = 11.2 cm (matches Ocea Plugger rod seat!)
  const stemCurve = new T.CatmullRomCurve3([
    new T.Vector3(-1.35, 3.25, 0),
    new T.Vector3(-0.75, 6.20, 0),
    new T.Vector3(0.35, 9.45, 0),
    new T.Vector3(1.10, 11.20, 0),
  ]);
  mesh(g, taperTube(stemCurve, 40, 24, 0.92, 0.62), MAT.stellaNavy());
  // Heavy offshore reel foot (sits flush inside Ocea Plugger S82XH reel seat at y = 11.35)
  mesh(g, extrude(splineShape([
    [-3.4, 11.10], [5.8, 11.10], [6.1, 11.42], [5.4, 11.62], [-2.8, 11.62], [-3.7, 11.42],
  ], 48), 1.45, 0.14, 24), MAT.stellaNavy());
  // Gold collar ring at base of stem
  mesh(g, torusX(1.52, 0.08, 1.42), MAT.stellaGold());

  g = def('guard', root, {
    n: 'Rear Hagane bumper guard', g: 'body', ex: [-4.6, -1.2, 0], pin: [-5.1, -0.8, 0],
    t: 'Champagne-gold anodized rear bumper shielding the Hagane body against boat gunwales and rod holders.',
  });
  mesh(g, latheX([
    [-5.35, 0.01], [-5.25, 0.95], [-4.85, 1.58], [-4.25, 1.95], [-3.85, 1.80], [-4.45, 1.15],
  ], 72), MAT.stellaGold(), [0, 0.15, 0]);

  g = def('guardScrews', root, {
    n: 'Guard retaining screws', g: 'body', ex: [-5.6, -1.5, 0], pin: [-5.2, -0.4, 0.6],
    t: 'Corrosion-proof stainless fasteners locking the rear bumper.',
  });
  screwZ(g, [-4.35, 0.15, 1.35], 1);
  screwZ(g, [-4.35, 0.15, -1.35], -1);

  g = def('oring', root, {
    n: 'X-Shield body gasket', g: 'body', inside: true, ex: [0, 0, 3.8], pin: [GX, GY + BODY_R, BODY_HALF],
    t: 'Full-perimeter waterproof O-ring sealing the Hagane body cover to IPX8 standards.',
  });
  mesh(g, torusZ(BODY_R - 0.16, 0.075, BODY_HALF + 0.02), MAT.rubber(), [GX, GY, 0]);

  g = def('plate', root, {
    n: 'Hagane side cover plate', g: 'body', shell: true, ex: [0, 0, 5.2], pin: [GX, GY + 1.8, BODY_HALF + 0.4],
    t: 'Rigid cold-forged side plate in midnight navy with gold perimeter bezel and STELLA SW engraving.',
  });
  mesh(g, cylZ(BODY_R, BODY_HALF, BODY_HALF + 0.34, 96), MAT.stellaNavy(), [GX, GY, 0]);
  mesh(g, torusZ(BODY_R - 0.08, 0.09, BODY_HALF + 0.34), MAT.stellaGold(), [GX, GY, 0]);
  mesh(g, uvFaceDiscZ(BODY_R - 0.14, 96), new T.MeshPhysicalMaterial({
    map: makeStellaBodyPlateTex(),
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.55,
    side: T.DoubleSide,
  }), [GX, GY, BODY_HALF + 0.36]);

  g = def('cap', root, {
    n: 'Opposite handle screw cap', g: 'body', ex: [0, 0, -5.2], pin: [GX, GY, -(BODY_HALF + 0.5)],
    t: 'Waterproof champagne-gold screw cap sealing the opposite side of the drive gear shaft.',
  });
  mesh(g, cylZ(0.86, -(BODY_HALF + 0.52), -BODY_HALF, 48), MAT.stellaGold(), [GX, GY, 0]);

  g = def('bearingGA', root, {
    n: 'Drive gear S-ARB bearing A', g: 'body', inside: true, at: [GX, GY, BODY_HALF - 0.12], ex: [0, 0, 4.4], pin: [0, 0.85, 0],
    t: 'Heavy outer S-ARB bearing supporting the drive gear shaft.',
  });
  bearing(g, 'z', 0.92, 0.45);

  g = def('bearingGB', root, {
    n: 'Drive gear S-ARB bearing B', g: 'body', inside: true, at: [GX, GY, -(BODY_HALF - 0.12)], ex: [0, 0, -3.8], pin: [0, 0.85, 0],
    t: 'Heavy inner S-ARB bearing bracing the opposite side of the Hagane drive gear.',
  });
  bearing(g, 'z', 0.92, 0.45);

  g = def('gear', handleSpin, {
    n: 'InfinityXross Hagane drive gear', g: 'body', inside: true, ex: [0, 0, 3.2], pin: [0, 2.25, 0],
    t: 'Cold-forged 3D-milled InfinityXross main gear (4.4 : 1 Power Gear) — widened tooth contact doubles offshore durability.',
    f: [['Gear ratio', '4.4 : 1 PG'], ['Technology', 'InfinityXross · Hagane']],
  });
  mesh(g, cylZ(2.38, -0.45, 0.45, 72), MAT.stellaDeepGold());
  gearTeethZ(g, 34, 2.48, 0, 0, new T.BoxGeometry(0.24, 0.16, 0.52), MAT.stellaGold());
  mesh(g, cylZ(0.54, -1.65, 1.65, 36), MAT.steel());

  g = def('pinion', rotorSpin, {
    n: 'InfinityDrive brass pinion', g: 'body', inside: true, ex: [5.4, 0, 0], pin: [-0.6, 0.65, 0],
    t: 'Precision-cut brass pinion with internal clearance around the main shaft for effortless winding under heavy load.',
  });
  mesh(g, cylX(0.56, -1.85, 3.25, 48), MAT.brass());
  mesh(g, cylX(0.76, -1.55, -0.35, 12), MAT.stellaGold());

  /* --- InfinityDrive Shaft & InfinityLoop Oscillation -------------------- */
  g = def('shaft', osc, {
    n: 'InfinityDrive main shaft', g: 'osc', inside: true, ex: [8.8, 0, 0], pin: [2.2, 0.35, 0],
    t: 'Surface-treated low-friction stainless main shaft supported independently from the pinion for 30% lighter handle rotation under load.',
  });
  mesh(g, cylX(0.32, -3.85, 8.15, 36), MAT.chrome());

  const oscSpin = new T.Group();
  oscSpin.position.set(-3.45, -1.05, -0.62);
  root.add(oscSpin);

  g = def('oscGear', oscSpin, {
    n: 'InfinityLoop oscillation gear', g: 'osc', inside: true, ex: [-2.8, -1.2, -2.0], pin: [0, 0.9, 0],
    t: 'Ultra-slow InfinityLoop oscillation drive laying PE 10 braid in dense parallel wraps for effortless offshore casting.',
  });
  mesh(g, cylZ(1.08, -0.22, 0.22, 48), MAT.stellaDeepGold());
  mesh(g, cylZ(0.16, 0.16, 0.52, 20), MAT.steel(), [STROKE, 0, 0]);

  g = def('slider', osc, {
    n: 'Oscillation slider block', g: 'osc', inside: true, ex: [-1.4, 0, -2.6], pin: [-3.2, -0.3, -0.3],
    t: 'Reinforced stainless slider converting InfinityLoop rotation into smooth axial spool travel.',
  });
  mesh(g, new T.BoxGeometry(0.95, 1.85, 0.42), MAT.steel(), [-3.45 + STROKE, -0.55, -0.32]);

  g = def('rod', root, {
    n: 'Dual guide rails', g: 'osc', inside: true, ex: [-1.2, 0, -3.2], pin: [-2.8, -0.9, -0.25],
    t: 'Twin hardened guide shafts eliminate oscillation play when cranking heavy fish.',
  });
  mesh(g, cylX(0.10, -4.6, -0.6, 20), MAT.silver(), [0, -0.95, -0.26]);
  mesh(g, cylX(0.10, -4.6, -0.6, 20), MAT.silver(), [0, 0.95, -0.26]);

  /* --- Cold-Forged 78 mm Offshore Power Handle & Fighting Knob ----------- */
  g = def('collar', handleSpin, {
    n: 'Handle X-Protect collar', g: 'handle', ex: [0, 0, 8.2], pin: [0, 0.6, 2.0],
    t: 'Champagne-gold sealed flange coupling the screw-in handle directly into the Hagane drive gear.',
  });
  mesh(g, ring('z', 1.98, 0.44, 0.78, 0.22, 48), MAT.stellaGold());

  g = def('handle', handleSpin, {
    n: '78 mm forged power handle', g: 'handle', ex: [0, 0, 9.6], pin: [0, -4.6, 6.2],
    t: 'Heavy cold-forged aluminum offshore crank arm (78 mm) delivering immense leverage with the 4.4 : 1 Power Gear ratio.',
    f: [['Length', '78 mm'], ['Gear ratio', '4.4 : 1 PG'], ['Side', 'Swappable left / right']],
  });
  mesh(g, latheZ(curve([[2.18, 0.56], [2.32, 0.76], [2.56, 0.78], [2.78, 0.64], [2.92, 0]], 32), 72), MAT.stellaNavy());
  const hArm = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 2.55),
    new T.Vector3(0, -0.25, 3.65),
    new T.Vector3(0, -1.20, 4.95),
    new T.Vector3(0, -3.40, 5.95),
    new T.Vector3(0, -6.10, 6.45),
    new T.Vector3(0, -ARM, 6.62),
  ], false, 'centripetal');
  mesh(g, taperTube(hArm, 96, 28, 0.48, 0.32), MAT.stellaNavy());
  mesh(g, new T.SphereGeometry(0.44, 36, 24), MAT.stellaGold(), [0, -ARM, 6.65]);
  mesh(g, cylZ(0.16, 6.65, KB + 4.45, 24), MAT.steel(), [0, -ARM, 0]);
  mesh(g, latheZ(curve([[6.82, 0.42], [6.94, 0.62], [7.08, 0.66], [7.15, 0.52]], 20), 48), MAT.stellaGold(), [0, -ARM, 0]);

  g = def('knobBearingA', handleSpin, {
    n: 'Knob S-ARB bearing, inner', g: 'handle', inside: true, at: [0, -ARM, KB + 0.58], ex: [0, 0, 11.4], pin: [0, 0.42, 0],
    t: 'Inner shielded S-ARB bearing inside the oversized offshore power knob.',
  });
  bearing(g, 'z', 0.42, 0.22);

  // Iconic Stella SW 20000 Oversized Two-Tone Round Power Fighting Knob!
  g = def('knob', handleSpin, {
    n: 'Oversized SW power knob', g: 'handle', shell: true, at: [0, -ARM, 0], ex: [0, 0, 12.6], pin: [0, 1.65, KB + 2.5],
    t: 'Oversized 48 mm offshore fighting ball knob with deep midnight-navy ergonomic grip and champagne-gold machined collar — built for full-palm tuna cranking.',
    f: [['Style', 'Offshore Round Power Ball'], ['Waterproofing', 'IPX8 Knob Seal']],
  });
  mesh(g, latheZ(
    curve([
      [KB, 0.54], [KB + 0.35, 0.72], [KB + 0.90, 1.08], [KB + 1.65, 1.52],
      [KB + 2.55, 1.72], [KB + 3.45, 1.58], [KB + 4.15, 1.18], [KB + 4.48, 0.78],
    ], 72).concat([[KB + 4.48, 0.42], [KB, 0.42], [KB, 0.54]]),
    96
  ), MAT.stellaNavy());
  // Signature champagne-gold grip bands around the power ball knob
  mesh(g, torusZ(1.66, 0.085, KB + 2.10), MAT.stellaGold());
  mesh(g, torusZ(1.62, 0.085, KB + 3.10), MAT.stellaGold());

  g = def('knobBearingB', handleSpin, {
    n: 'Knob S-ARB bearing, outer', g: 'handle', inside: true, at: [0, -ARM, KB + 4.05], ex: [0, 0, 13.8], pin: [0, 0.42, 0],
    t: 'Outer shielded S-ARB knob bearing beneath the gold waterproof end cap.',
  });
  bearing(g, 'z', 0.42, 0.22);

  g = def('knobScrew', handleSpin, {
    n: 'Knob retaining screw', g: 'handle', inside: true, ex: [0, 0, 14.5], pin: [0.16, -ARM, KB + 4.48],
    t: 'Stainless axle bolt fastening the power ball knob.',
  });
  screwZ(g, [0, -ARM, KB + 4.42], 1);

  g = def('knobCap', handleSpin, {
    n: 'Gold waterproof knob cap', g: 'handle', at: [0, -ARM, 0], ex: [0, 0, 15.2], pin: [0.42, 0.42, KB + 4.60],
    t: 'Machined champagne-gold end cap with IPX8 O-ring seal closing the power knob.',
  });
  mesh(g, latheZ(curve([[KB + 4.44, 0.80], [KB + 4.54, 0.76], [KB + 4.62, 0.56], [KB + 4.66, 0]], 28), 72), MAT.stellaGold());
  mesh(g, torusZ(0.75, 0.045, KB + 4.53), MAT.chrome());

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
    dashed([-8.5, 0, 0], [36.0, 0, 0]);
    dashed([GX, GY, -6.0], [GX, GY, KB + 18]);
    dashed([kx, ky, KB + 5], [kx, ky, KB + 18]);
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
