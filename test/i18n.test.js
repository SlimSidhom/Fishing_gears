import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  BADGES,
  computeTensionState,
  evaluateFightVerdict,
} from '../src/ui/gamification.js';
import {
  BADGES_I18N,
  BRAID_I18N,
  FISH_I18N,
  GROUPS_I18N,
  LANG_STORAGE_KEY,
  PARTS_I18N,
  STRINGS,
  STRIP_STEPS_I18N,
  SUPPORTED_LANGS,
  createI18n,
  getInitialLang,
} from '../src/ui/i18n.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

function extractPlaceholders(str) {
  return Array.from(str.matchAll(/\{(\w+)\}/g), (m) => m[1]).sort();
}

function extractEmeraldasPartIds() {
  const src = readFileSync(new URL('../src/reels/emeraldas-air.js', import.meta.url), 'utf8');
  const ids = [];
  for (const match of src.matchAll(/\b(?:def|washer)\('([a-zA-Z0-9_]+)'/g)) {
    ids.push(match[1]);
  }
  return ids;
}

function extractStripStepCount() {
  const src = readFileSync(new URL('../src/reels/emeraldas-air.js', import.meta.url), 'utf8');
  const block = src.match(/export const STRIP_STEPS = \[([\s\S]*?)\r?\n\];/);
  assert.ok(block, 'STRIP_STEPS block should be found in emeraldas-air.js');
  return Array.from(block[1].matchAll(/\{\s*t:\s*'/g)).length;
}

test('SUPPORTED_LANGS and LANG_STORAGE_KEY match expected constants', () => {
  assert.deepEqual([...SUPPORTED_LANGS], ['en', 'fr']);
  assert.equal(LANG_STORAGE_KEY, 'reel-lang');
});

test('STRINGS.en and STRINGS.fr have exact key parity, non-empty strings, and matching placeholders', () => {
  const enKeys = Object.keys(STRINGS.en).sort();
  const frKeys = Object.keys(STRINGS.fr).sort();

  const missingInFr = enKeys.filter((k) => !Object.prototype.hasOwnProperty.call(STRINGS.fr, k));
  const missingInEn = frKeys.filter((k) => !Object.prototype.hasOwnProperty.call(STRINGS.en, k));

  assert.deepEqual(missingInFr, [], `Missing keys in STRINGS.fr: ${missingInFr.join(', ')}`);
  assert.deepEqual(missingInEn, [], `Missing keys in STRINGS.en: ${missingInEn.join(', ')}`);
  assert.ok(enKeys.length > 80, 'Expected comprehensive UI string dictionary');

  for (const key of enKeys) {
    assert.equal(typeof STRINGS.en[key], 'string', `STRINGS.en.${key} must be a string`);
    assert.equal(typeof STRINGS.fr[key], 'string', `STRINGS.fr.${key} must be a string`);
    assert.ok(STRINGS.en[key].trim().length > 0, `STRINGS.en.${key} must be non-empty`);
    assert.ok(STRINGS.fr[key].trim().length > 0, `STRINGS.fr.${key} must be non-empty`);
    assert.deepEqual(
      extractPlaceholders(STRINGS.fr[key]),
      extractPlaceholders(STRINGS.en[key]),
      `Placeholder mismatch for key "${key}"`
    );
  }
});

test('PARTS_I18N.fr covers every single one of the 53 parts in emeraldas-air.js', () => {
  const sourceIds = extractEmeraldasPartIds();
  const uniqueSourceIds = [...new Set(sourceIds)];
  assert.equal(uniqueSourceIds.length, 53, 'emeraldas-air.js should define 53 unique parts');

  const frIds = Object.keys(PARTS_I18N.fr);
  assert.equal(frIds.length, 53, 'PARTS_I18N.fr should contain 53 parts');

  const missing = uniqueSourceIds.filter((id) => !PARTS_I18N.fr[id]);
  const extra = frIds.filter((id) => !uniqueSourceIds.includes(id));
  assert.deepEqual(missing, [], `Missing French translations for parts: ${missing.join(', ')}`);
  assert.deepEqual(extra, [], `Extra unknown part IDs in PARTS_I18N.fr: ${extra.join(', ')}`);

  for (const id of uniqueSourceIds) {
    const entry = PARTS_I18N.fr[id];
    assert.equal(typeof entry.name, 'string', `PARTS_I18N.fr.${id}.name must be a string`);
    assert.equal(typeof entry.text, 'string', `PARTS_I18N.fr.${id}.text must be a string`);
    assert.ok(entry.name.trim().length > 0, `PARTS_I18N.fr.${id}.name must be non-empty`);
    assert.ok(entry.text.trim().length > 0, `PARTS_I18N.fr.${id}.text must be non-empty`);
    if (entry.facts !== undefined) {
      assert.ok(Array.isArray(entry.facts), `PARTS_I18N.fr.${id}.facts must be an array`);
      for (const pair of entry.facts) {
        assert.equal(pair.length, 2, `Each fact for ${id} must be a [key, value] tuple`);
        assert.ok(pair[0].trim().length > 0 && pair[1].trim().length > 0);
      }
    }
  }
});

test('STRIP_STEPS_I18N, BADGES_I18N, GROUPS_I18N, FISH_I18N, and BRAID_I18N have full coverage', () => {
  const stepCount = extractStripStepCount();
  assert.equal(stepCount, 11);
  assert.equal(STRIP_STEPS_I18N.fr.length, 11);
  for (const [idx, step] of STRIP_STEPS_I18N.fr.entries()) {
    assert.ok(typeof step.t === 'string' && step.t.trim().length > 0, `Step ${idx} title missing`);
    assert.ok(typeof step.d === 'string' && step.d.trim().length > 0, `Step ${idx} description missing`);
  }

  const badgeIds = BADGES.map((b) => b.id);
  assert.equal(badgeIds.length, 8);
  for (const lang of SUPPORTED_LANGS) {
    assert.deepEqual(Object.keys(BADGES_I18N[lang]).sort(), [...badgeIds].sort());
    for (const id of badgeIds) {
      assert.ok(BADGES_I18N[lang][id].title.trim().length > 0);
      assert.ok(BADGES_I18N[lang][id].desc.trim().length > 0);
    }
  }

  const groupIds = ['spool', 'rotor', 'body', 'osc', 'handle'];
  for (const lang of SUPPORTED_LANGS) {
    assert.deepEqual(Object.keys(GROUPS_I18N[lang]).sort(), [...groupIds].sort());
    for (const id of groupIds) {
      assert.ok(GROUPS_I18N[lang][id].trim().length > 0);
    }
  }

  const speciesIds = ['squid', 'bigsquid', 'bass', 'tuna40', 'tuna80', 'tuna120'];
  for (const lang of SUPPORTED_LANGS) {
    assert.deepEqual(Object.keys(FISH_I18N[lang]).sort(), [...speciesIds].sort());
    for (const id of speciesIds) {
      assert.ok(FISH_I18N[lang][id].trim().length > 0);
    }
  }
  assert.equal(FISH_I18N.fr.squid, 'Calamar');
  assert.equal(FISH_I18N.fr.bigsquid, 'Gros calamar');
  assert.equal(FISH_I18N.fr.bass, 'Bar');
  assert.equal(FISH_I18N.fr.tuna40, 'Thon 40 kg');
  assert.equal(FISH_I18N.fr.tuna80, 'Thon 80 kg');
  assert.equal(FISH_I18N.fr.tuna120, 'Thon 120 kg');

  assert.equal(BRAID_I18N.en.length, 5);
  assert.equal(BRAID_I18N.fr.length, 5);
  assert.deepEqual([...BRAID_I18N.en], ['yellow', 'blue', 'green', 'purple', 'red']);
  assert.deepEqual([...BRAID_I18N.fr], ['jaune', 'bleu', 'vert', 'violet', 'rouge']);
});

test('getInitialLang checks saved preference before navigator language and defaults to en', () => {
  assert.equal(getInitialLang(memoryStorage({ [LANG_STORAGE_KEY]: 'fr' }), 'en-US'), 'fr');
  assert.equal(getInitialLang(memoryStorage({ [LANG_STORAGE_KEY]: 'en' }), 'fr-FR'), 'en');
  assert.equal(getInitialLang(memoryStorage(), 'fr-FR'), 'fr');
  assert.equal(getInitialLang(memoryStorage(), 'fr-CA'), 'fr');
  assert.equal(getInitialLang(memoryStorage(), 'FR'), 'fr');
  assert.equal(getInitialLang(memoryStorage(), 'en-GB'), 'en');
  assert.equal(getInitialLang(memoryStorage({ [LANG_STORAGE_KEY]: 'de' }), 'fr-BE'), 'fr');
  assert.equal(getInitialLang(memoryStorage({ [LANG_STORAGE_KEY]: 'jp' }), 'es-ES'), 'en');
  assert.equal(getInitialLang(null, ''), 'en');

  const brokenStorage = {
    getItem() { throw new Error('SecurityError'); },
  };
  assert.equal(getInitialLang(brokenStorage, 'fr-CH'), 'fr');
  assert.equal(getInitialLang(brokenStorage, 'en-US'), 'en');
});

test('createI18n interpolates strings, switches languages, and translates metadata helpers', () => {
  const i18n = createI18n('en');
  assert.equal(i18n.getLang(), 'en');
  assert.equal(
    i18n.t('lineOnSpool', { m: '150.0', next: '5.0' }),
    'Line on spool 150.0 m · next colour in 5.0 m'
  );
  assert.equal(i18n.groupLabel('spool'), 'Spool and drag');
  assert.equal(i18n.fishName('bass'), 'Sea bass');
  assert.equal(i18n.braidName(2), 'green');
  assert.equal(i18n.badgeCopy('first-cast').title, 'First Cast');
  assert.equal(i18n.t('unknownKey'), 'unknownKey');

  // Invalid language is ignored cleanly
  assert.equal(i18n.setLang('es'), 'en');

  assert.equal(i18n.setLang('fr'), 'fr');
  assert.equal(i18n.getLang(), 'fr');
  assert.equal(
    i18n.t('lineOnSpool', { m: '150.0', next: '5.0' }),
    'Fil sur bobine 150.0 m · prochaine couleur dans 5.0 m'
  );
  assert.equal(i18n.groupLabel('spool'), 'Bobine et frein');
  assert.equal(i18n.fishName('bass'), 'Bar');
  assert.equal(i18n.braidName(2), 'vert');
  assert.equal(i18n.badgeCopy('first-cast').title, 'Premier lancer');
  assert.equal(i18n.t('dragHoldToReel'), 'Mouliner (maintenir)');
  assert.equal(i18n.t('dragHookedDistance'), 'Distance au ferrage');
  assert.equal(i18n.t('dragFishDistance'), 'Distance du poisson');
  assert.equal(i18n.t('dragRodBend'), 'Courbure canne');
  assert.equal(i18n.t('dragViewFight'), 'Vue combat');
  assert.equal(i18n.t('dragViewFish'), 'Voir poisson');
  assert.equal(i18n.t('dragViewReel'), 'Vue moulinet');
  assert.equal(i18n.t('dragViewInside'), 'Rondelles');
  assert.equal(
    i18n.t('dragZoomHint'),
    'Zoomez librement (molette/pincement) pour observer la canne, le moulinet ou le poisson.'
  );
});

test('partCopy and stripStepCopy translate parts, Approx. size facts, and strip steps', () => {
  const i18n = createI18n('en');
  const enKnob = {
    name: 'Drag knob',
    text: 'English description',
    facts: [
      ['Rated max drag', '10 kgf at the line'],
      ['Simulated torque', 'Illustrative'],
      ['Approx. size', '43 × 43 × 9.0 mm'],
    ],
  };
  const enSeal = {
    name: 'Drag knob seal',
    text: 'Rubber ring',
    facts: [['Approx. size', '22 × 22 × 1.0 mm']],
  };
  const enStep0 = { t: 'Drag knob', d: 'The knob threads onto the main shaft.' };

  assert.deepEqual(i18n.partCopy('dragKnob', enKnob), enKnob);
  assert.deepEqual(i18n.stripStepCopy(0, enStep0), enStep0);

  i18n.setLang('fr');
  const frKnob = i18n.partCopy('dragKnob', enKnob);
  assert.equal(frKnob.name, 'Bouton de frein');
  assert.match(frKnob.text, /axe principal/i);
  assert.deepEqual(frKnob.facts[frKnob.facts.length - 1], ['Taille approx.', '43 × 43 × 9.0 mm']);
  assert.equal(frKnob.facts.length, 3);

  const frSeal = i18n.partCopy('dragSeal', enSeal);
  assert.equal(frSeal.name, 'Joint de bouton de frein');
  assert.deepEqual(frSeal.facts, [['Taille approx.', '22 × 22 × 1.0 mm']]);

  const frStep0 = i18n.stripStepCopy(0, enStep0);
  assert.equal(frStep0.t, 'Bouton de frein');
  assert.match(frStep0.d, /rondelles de frein/i);
});

test('tensionLabel translates all 11 tension codes in both EN and FR', () => {
  const codes = [
    'ready',
    'empty',
    'low-spool',
    'tear-risk',
    'atd-slip',
    'high-tension',
    'steady-hold',
    'drag-screaming',
    'heavy-load',
    'near-slip',
    'holding-firm',
  ];

  const en = createI18n('en');
  const fr = createI18n('fr');

  for (const code of codes) {
    const enVal = en.tensionLabel(code);
    const frVal = fr.tensionLabel(code);
    assert.ok(enVal.length > 0 && enVal !== code, `EN tensionLabel missing for ${code}`);
    assert.ok(frVal.length > 0 && frVal !== code, `FR tensionLabel missing for ${code}`);
    assert.notEqual(enVal, frVal, `FR tensionLabel should translate ${code}`);
  }
});

test('all data-i18n attributes in index.html exist in both STRINGS.en and STRINGS.fr', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const keys = Array.from(html.matchAll(/data-i18n="([a-zA-Z0-9_]+)"/g), (m) => m[1]);
  assert.ok(keys.length > 20, 'Expected data-i18n attributes in index.html');
  for (const key of keys) {
    assert.ok(Object.prototype.hasOwnProperty.call(STRINGS.en, key), `Missing STRINGS.en key for data-i18n="${key}"`);
    assert.ok(Object.prototype.hasOwnProperty.call(STRINGS.fr, key), `Missing STRINGS.fr key for data-i18n="${key}"`);
  }
});

test('verdictCopy translates all 5 verdict codes cleanly in both EN and FR', () => {
  const en = createI18n('en');
  const fr = createI18n('fr');

  const cases = [
    {
      verdict: evaluateFightVerdict({
        species: 'bigsquid',
        peakPull: 2.6,
        dragSetting: 1.5,
        netOut: -12.0,
        grossOut: 1.4,
        status: 'Holding',
        fishDistM: 0.4,
      }),
      enTitle: 'Landed at boatside!',
      frTitle: 'Prise ramenée au bord !',
      expectNums: ['0.4', '1.4', '2.6'],
    },
    {
      verdict: evaluateFightVerdict({
        species: 'bass',
        peakPull: 4.8,
        dragSetting: 6.0,
        netOut: -14.0,
        grossOut: 0,
        status: 'Holding',
        fishDistM: 0.2,
      }),
      enTitle: 'Landed at boatside!',
      frTitle: 'Prise ramenée au bord !',
      expectNums: ['0.2', '4.8'],
    },
    {
      verdict: evaluateFightVerdict({
        species: 'squid',
        peakPull: 1.3,
        dragSetting: 1.0,
        netOut: -2.1,
        grossOut: 0.8,
        status: 'Holding',
      }),
      enTitle: 'Clean catch!',
      frTitle: 'Belle prise !',
      expectNums: ['0.8', '1.3', '2.1'],
    },
    {
      verdict: evaluateFightVerdict({
        species: 'bass',
        peakPull: 5.0,
        dragSetting: 2.5,
        netOut: 2.4,
        grossOut: 2.4,
        status: 'Holding',
      }),
      enTitle: 'Clean catch!',
      frTitle: 'Belle prise !',
      expectNums: ['2.4', '5.0'],
    },
    {
      verdict: evaluateFightVerdict({
        species: 'bass',
        peakPull: 5.0,
        dragSetting: 0.4,
        netOut: 30,
        grossOut: 30,
        status: 'Line exhausted',
      }),
      enTitle: 'Spooled!',
      frTitle: 'Bobine vidée !',
      expectNums: ['5.0'],
    },
    {
      verdict: evaluateFightVerdict({
        species: 'bigsquid',
        peakPull: 2.6,
        dragSetting: 5.0,
        netOut: 0,
        grossOut: 0,
        status: 'Holding',
      }),
      enTitle: 'Too tight for squid!',
      frTitle: 'Frein trop serré pour le calamar !',
      expectNums: ['5.0'],
    },
    {
      verdict: evaluateFightVerdict({
        species: 'bass',
        peakPull: 4.5,
        dragSetting: 6.0,
        netOut: 0,
        grossOut: 0,
        status: 'Holding',
      }),
      enTitle: 'Held solid',
      frTitle: 'Tenue impeccable',
      expectNums: ['4.5'],
    },
    {
      verdict: evaluateFightVerdict({
        species: 'squid',
        peakPull: 1.1,
        dragSetting: 2.0,
        netOut: 0,
        grossOut: 0,
        status: 'Holding',
      }),
      enTitle: 'Held solid',
      frTitle: 'Tenue impeccable',
      expectNums: ['1.1'],
    },
  ];

  for (const c of cases) {
    const enOut = en.verdictCopy(c.verdict);
    const frOut = fr.verdictCopy(c.verdict);
    assert.equal(enOut.title, c.enTitle);
    assert.equal(frOut.title, c.frTitle);
    assert.ok(enOut.detail.length > 10);
    assert.ok(frOut.detail.length > 10);
    assert.doesNotMatch(enOut.detail, /\{\w+\}/, `Unresolved placeholder in EN ${c.verdict.code}`);
    assert.doesNotMatch(frOut.detail, /\{\w+\}/, `Unresolved placeholder in FR ${c.verdict.code}`);
    for (const num of c.expectNums) {
      assert.ok(enOut.detail.includes(num), `EN ${c.verdict.code} detail should include ${num}`);
      assert.ok(frOut.detail.includes(num), `FR ${c.verdict.code} detail should include ${num}`);
    }
  }

  // Also verify live computeTensionState code hand-off
  const tState = computeTensionState({
    species: 'bigsquid',
    pullKgf: 2.4,
    dragLimitKgf: 1.5,
    slipSpeedMs: 0.7,
    lineLeftM: 120,
  });
  assert.equal(en.tensionLabel(tState.code), 'Smooth ATD slip');
  assert.equal(fr.tensionLabel(tState.code), 'Frein ATD fluide');
});

test('dragStatusLabel translates drag statuses in both EN and FR', () => {
  const en = createI18n('en');
  const fr = createI18n('fr');

  assert.equal(en.dragStatusLabel('Holding'), 'Holding');
  assert.equal(fr.dragStatusLabel('Holding'), 'En tenue');
  assert.equal(fr.dragStatusLabel('Slipping'), 'Frein glisse');
  assert.equal(fr.dragStatusLabel('Paused'), 'En pause');
  assert.equal(fr.dragStatusLabel('Closing bail'), 'Fermeture pick-up');
  assert.equal(fr.dragStatusLabel('Line exhausted'), 'Bobine vidée');
  assert.equal(fr.dragStatusLabel('Landed'), 'Au bord');
});
