/**
 * Pure, DOM-free multi-reel catalog describing every supported reel,
 * its matching rod, fishing discipline, drag/spool limits, and species roster.
 * Safe to import in both browser and Node unit tests.
 */

export const REEL_IDS = Object.freeze(['emeraldas-air', 'stella-sw-14000xg']);
export const DEFAULT_REEL_ID = 'emeraldas-air';

export const STELLA_SCHEMATIC_URL =
  'https://images.salsify.com/image/upload/s--j7gIOY3a--/vh2oku39bqaj1pha30yv.pdf';

export const REEL_CATALOG = Object.freeze({
  'emeraldas-air': Object.freeze({
    id: 'emeraldas-air',
    brand: 'Daiwa',
    model: 'Emeraldas Air',
    edition: 'PC LT2500-H · 2025',
    techTag: 'ATD Type-L',
    discipline: 'eging',
    rodStyle: 'emeraldas',
    rodName: 'Daiwa 24 Emeraldas AIR 83ML',
    accentTheme: 'emerald',
    maxDragKg: 10,
    minDragKg: 0.2,
    dragStepKg: 0.1,
    defaultDragKg: 1.0,
    lineCapM: 200,
    lineStartM: 150,
    fillPresets: Object.freeze(['30', '150', '200']),
    minHookDistM: 2,
    maxHookDistM: 50,
    defaultHookDistM: 10,
    castToStrike: false,
    species: Object.freeze(['squid', 'bigsquid', 'bass']),
    defaultSpecies: 'bigsquid',
    specs: Object.freeze({
      weight: '175 g',
      gearRatio: '5.7 : 1',
      retrieve: '80 cm',
      maxDrag: '10 kgf',
      bearings: '12 + 1',
      peCapacity: 'PE 0.8 · 200 m',
    }),
  }),
  'stella-sw-14000xg': Object.freeze({
    id: 'stella-sw-14000xg',
    brand: 'Shimano',
    model: 'Stella SW 14000XG',
    edition: 'STL-SW14000XG · S-ARB',
    techTag: 'X-Tough · HeatSink',
    discipline: 'tuna-casting',
    rodStyle: 'tuna-casting',
    rodName: 'Shimano Ocea Plugger S82XH',
    accentTheme: 'stella',
    schematicUrl: STELLA_SCHEMATIC_URL,
    maxDragKg: 25,
    minDragKg: 1.0,
    dragStepKg: 0.5,
    defaultDragKg: 11.0,
    lineCapM: 300,
    lineStartM: 260,
    fillPresets: Object.freeze(['100', '220', '300']),
    minHookDistM: 15,
    maxHookDistM: 90,
    defaultHookDistM: 35,
    castToStrike: true,
    species: Object.freeze(['tuna40', 'tuna80', 'tuna120']),
    defaultSpecies: 'tuna80',
    specs: Object.freeze({
      weight: '675 g',
      gearRatio: '6.2 : 1',
      retrieve: '134 cm',
      maxDrag: '25 kgf',
      bearings: '13 + 1',
      peCapacity: 'PE 6 · 300 m',
    }),
  }),
});

export function resolveReelId(id) {
  if (typeof id !== 'string') return DEFAULT_REEL_ID;
  if (Object.prototype.hasOwnProperty.call(REEL_CATALOG, id)) return id;
  if (id === 'stella-sw-20000' || id === 'stella') return 'stella-sw-14000xg';
  return DEFAULT_REEL_ID;
}

export function getReelMeta(id) {
  return REEL_CATALOG[resolveReelId(id)];
}

export function isValidReelId(id) {
  return (
    typeof id === 'string' &&
    (Object.prototype.hasOwnProperty.call(REEL_CATALOG, id) || id === 'stella-sw-20000')
  );
}
