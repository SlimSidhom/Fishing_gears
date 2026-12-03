/**
 * Pure, DOM-free multi-reel catalog describing every supported reel,
 * its matching rod, fishing discipline, drag/spool limits, and species roster.
 * Safe to import in both browser and Node unit tests.
 */

export const REEL_IDS = Object.freeze(['emeraldas-air', 'stella-sw-20000']);
export const DEFAULT_REEL_ID = 'emeraldas-air';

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
  'stella-sw-20000': Object.freeze({
    id: 'stella-sw-20000',
    brand: 'Shimano',
    model: 'Stella SW 20000PG',
    edition: 'SW-D · 2026',
    techTag: 'XX-Tough · HeatSink',
    discipline: 'tuna-casting',
    rodStyle: 'tuna-casting',
    rodName: 'Shimano Ocea Plugger S82XH',
    accentTheme: 'stella',
    maxDragKg: 30,
    minDragKg: 1.0,
    dragStepKg: 0.5,
    defaultDragKg: 11.0,
    lineCapM: 300,
    lineStartM: 260,
    fillPresets: Object.freeze(['100', '220', '300']),
    minHookDistM: 20,
    maxHookDistM: 120,
    defaultHookDistM: 55,
    castToStrike: true,
    species: Object.freeze(['yellowfin', 'bluefin']),
    defaultSpecies: 'bluefin',
    specs: Object.freeze({
      weight: '905 g',
      gearRatio: '4.4 : 1',
      retrieve: '104 cm',
      maxDrag: '30 kgf',
      bearings: '13 + 1',
      peCapacity: 'PE 10 · 300 m',
    }),
  }),
});

export function getReelMeta(id) {
  return REEL_CATALOG[id] || REEL_CATALOG[DEFAULT_REEL_ID];
}

export function isValidReelId(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(REEL_CATALOG, id);
}
