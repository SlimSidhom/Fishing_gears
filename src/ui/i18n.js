/**
 * Pure, DOM-free English & French localization module for the Emeraldas Air
 * interactive 3D reel viewer. Safe to import in both browser and Node tests.
 */

export const SUPPORTED_LANGS = Object.freeze(['en', 'fr']);
export const LANG_STORAGE_KEY = 'reel-lang';

export const GROUPS_I18N = Object.freeze({
  en: Object.freeze({
    spool: 'Spool and drag',
    rotor: 'Rotor and bail',
    body: 'Body and gears',
    osc: 'Oscillation',
    handle: 'Handle',
  }),
  fr: Object.freeze({
    spool: 'Bobine et frein',
    rotor: 'Rotor et pick-up',
    body: 'Bâti et engrenages',
    osc: 'Oscillation',
    handle: 'Manivelle',
  }),
});

export const FISH_I18N = Object.freeze({
  en: Object.freeze({
    squid: 'Squid',
    bigsquid: 'Big squid',
    bass: 'Sea bass',
    tuna40: '40 kg Tuna',
    tuna80: '80 kg Tuna',
    tuna120: '120 kg Tuna',
  }),
  fr: Object.freeze({
    squid: 'Calamar',
    bigsquid: 'Gros calamar',
    bass: 'Bar',
    tuna40: 'Thon 40 kg',
    tuna80: 'Thon 80 kg',
    tuna120: 'Thon 120 kg',
  }),
});

export const BRAID_I18N = Object.freeze({
  en: Object.freeze(['yellow', 'blue', 'green', 'purple', 'red']),
  fr: Object.freeze(['jaune', 'bleu', 'vert', 'violet', 'rouge']),
});

export const BADGES_I18N = Object.freeze({
  en: Object.freeze({
    'first-cast': Object.freeze({
      title: 'First Cast',
      desc: 'Release 5 m of braid over the LC-ABS lip.',
    }),
    'smooth-wind': Object.freeze({
      title: 'Airdrive Flow',
      desc: 'Complete a full handle revolution.',
    }),
    'xray-scout': Object.freeze({
      title: 'X-Ray Scout',
      desc: 'Inspect an internal gear or bearing.',
    }),
    'master-mechanic': Object.freeze({
      title: 'Master Mechanic',
      desc: 'Reach the final assembly in Strip-down.',
    }),
    'squid-tamer': Object.freeze({
      title: 'Squid Tamer',
      desc: 'Land a Squid or Big Squid with smooth ATD drag.',
    }),
    'trophy-bass': Object.freeze({
      title: 'Bass Wrangler',
      desc: 'Hold strong against a surging Sea Bass.',
    }),
    'pump-master': Object.freeze({
      title: 'Pump Master',
      desc: 'Land a catch using at least two clean Lift → Drop & Reel pumps.',
    }),
    'tuna-slayer': Object.freeze({
      title: 'Red Tuna Slayer',
      desc: 'Cast a topwater popper and land a 40, 80, or 120 kg Red Tuna on the Stella SW 14000XG.',
    }),
  }),
  fr: Object.freeze({
    'first-cast': Object.freeze({
      title: 'Premier lancer',
      desc: 'Libérez 5 m de tresse par-dessus la lèvre LC-ABS.',
    }),
    'smooth-wind': Object.freeze({
      title: 'Fluidité Airdrive',
      desc: 'Effectuez un tour complet de manivelle.',
    }),
    'xray-scout': Object.freeze({
      title: 'Œil aux rayons X',
      desc: 'Inspectez un engrenage ou un roulement interne.',
    }),
    'master-mechanic': Object.freeze({
      title: 'Maître mécanicien',
      desc: 'Atteignez la dernière étape du démontage.',
    }),
    'squid-tamer': Object.freeze({
      title: 'As de l’eging',
      desc: 'Ramenez un calamar ou un gros calamar grâce au frein ATD.',
    }),
    'trophy-bass': Object.freeze({
      title: 'Dompteur de bar',
      desc: 'Maîtrisez les rushs puissants d’un bar.',
    }),
    'pump-master': Object.freeze({
      title: 'Maître du pompage',
      desc: 'Ramenez une prise grâce à au moins deux pompages propres (lever → baisser et mouliner).',
    }),
    'tuna-slayer': Object.freeze({
      title: 'Chasseur de thon rouge',
      desc: 'Lancez un popper de surface et ramenez un thon rouge de 40, 80 ou 120 kg au Stella SW 14000XG.',
    }),
  }),
});

export const STRINGS = Object.freeze({
  en: Object.freeze({
    // Page & header
    pageTitle: 'Emeraldas Air — Interactive 3D Reel Lab',
    canvasAria: 'Interactive 3D model of the reel. Use the parts list to move the camera to a component.',
    eyebrowBrand: 'Daiwa · Eging Reel',
    eyebrowTech: 'ATD Type-L',
    heroSubtitle: 'PC LT2500-H · 2025 · interactive 3D teardown',
    specsAria: 'Key specifications',
    specWeight: 'Weight',
    specGearRatio: 'Gear ratio',
    specRetrieve: 'Rated retrieve',
    specMaxDrag: 'Rated max drag',
    specBearings: 'Bearings',

    // Topbar, theme & language switcher
    topbarAria: 'Explorer, theme, and language controls',
    btnBadgesTitle: 'View discovered parts, badges, and shortcuts',
    badgesCountAria: 'Badges unlocked',
    btnThemeTitle: 'Switch between Night Sea and Day Chart themes (T)',
    themeDark: 'Night Sea',
    themeLight: 'Day Chart',
    langSwitchTitle: 'Switch language EN / FR (L)',
    langSwitchAria: 'Switch language (English / Français)',
    langLabel: 'EN',
    langName: 'English',

    // Field Log & Quick Keys
    fieldLogAria: 'Explorer progress and badges',
    fieldLogKicker: 'Digital Playground',
    fieldLogTitle: 'Field Log',
    catchChipTitle: 'Fish landed in Drag Demo',
    catchUnit: 'landed',
    closeFieldLogAria: 'Close Field Log',
    partsDiscovered: '{count} / {total} parts discovered',
    badgesGridAria: 'Achievement badges',
    kbdSheetAria: 'Keyboard shortcuts',
    kbdTitle: 'Quick Keys',
    kbdCamera: 'Camera',
    kbdWind: 'Wind',
    kbdRodPitch: 'Rod pitch',
    kbdXray: 'X-ray',
    kbdDrag: 'Drag',
    kbdTheme: 'Theme',
    kbdLang: 'EN / FR',
    kbdReset: 'Reset',
    kbdSpace: 'Space',
    resetProgress: 'Reset progress',
    badgeUnlocked: 'Badge Unlocked',

    // Camera dock presets
    dockAria: 'Quick-view camera presets',
    dockHero: 'Hero',
    dockSpool: 'Spool',
    dockMq: 'MQ Body',
    dockCutaway: 'Cutaway',
    dockFight: 'Fight Cam',
    dockRod: 'Rod Bend',
    dockFish: 'Fish Cam',

    // Side panel & main controls
    panelAria: 'Reel parts',
    btnHome: 'Whole reel',
    btnSpin: 'Turn handle',
    btnStep: 'One turn',
    btnStepTurning: 'Turning…',
    btnXray: 'X-ray',
    btnPins: 'Labels',
    btnBailOpen: 'Open bail',
    btnBailClose: 'Close bail',
    btnCast: 'Cast 5 m',
    btnCastStop: 'Stop cast',
    btnStrip: 'Strip down',
    btnDrag: 'Drag demo',
    btnSound: 'Sound',
    sliderExplode: 'Explode',
    sliderCut: 'Cut',
    sliderSpeed: 'Speed',
    speedOutput: '{speed} handle turns/s',
    motionReadoutAria: 'Reel motion',
    dirIn: 'in',
    dirOut: 'out',
    pickupReadout: '{pickup} cm/turn at this fill · {speed} cm/s{dir}',
    drivetrainReadout: 'Handle {handle} rev · Rotor {rotor} rev · Spool {spool} mm back',
    disclaimerNote: 'Daiwa ratings appear above. The model groups parts for teaching and uses estimated dimensions and motion.',

    // Line chip & tooltips
    resetLine: 'Reset line',
    lineEmpty: 'Spool empty',
    lineFull: 'Spool full · {cap} m',
    lineOnSpool: 'Line on spool {m} m · next colour in {next} m',
    braidLabel: 'Multicolour PE braid',
    tipAntiReverse: 'Anti-reverse: the handle only winds forward',
    tipDragToWind: '{name} · drag to wind',
    webglFail: 'This browser could not start WebGL, so the 3D model cannot be shown.',

    // Explore & part detail
    exploreKicker: 'Explore',
    exploreTitle: 'Pick a part',
    exploreLead: 'Click any part of the reel or choose one below and the camera flies in. Slide Explode to pull all {count} parts apart like a parts diagram.',
    exploreControls: 'Scroll or pinch to zoom toward the pointer. Drag to orbit. Right-drag or two-finger drag to pan. Drag the handle or its knob to wind the reel by hand.',
    exploreHint: 'Use the bottom dock (or keys 1–4) for instant macro views, or jump into Drag demo to fight an animated 3D Squid or Sea Bass on the line.',
    partNumber: 'No. {num} · {group}',
    approxSizeLabel: 'Approx. size',

    // Strip-down panel
    stripKicker: 'Strip-down',
    stripStepKicker: 'Strip-down · Step {step} of {total}',
    stripIntroTitle: 'Explore the assemblies',
    stripIntroLead: 'Step through a simplified teaching teardown. Pick a part in any step to see how it works.',
    stripDiagramPre: 'Use ',
    stripDiagramLink: 'Daiwa’s exploded diagram',
    stripDiagramPost: ' to identify actual replacement parts.',
    stripBack: 'Back',
    stripStart: 'Start',
    stripNext: 'Next',
    stripReassemble: 'Reassemble',
    stripExit: 'Exit',

    // Drag demo panel & controls
    dragKicker: 'Drag demo · Live Fight',
    dragTitle: 'Set the drag, fight the catch',
    dragLead: 'Pick a species, tune your ATD drag, and watch the squid or sea bass surge against the braid while the spool slips and clicks.',
    dragLabel: 'Drag',
    dragValue: '{kg} kgf',
    dragValueAria: '{kg} kilogram-force at full spool',
    dragFillHint: 'Setting = force at full spool. As the spool empties, it takes more pull to reach the same torque.',
    dragStartingFill: 'Starting fill',
    dragFillCurrent: 'As opened · {m} m',
    dragFishGroupAria: 'Fish',
    dragFishPulls: 'Fish pulls',
    dragStartFight: 'Start fight',
    dragNextSurge: 'Trigger surge',
    dragWindHandle: 'Wind handle',
    dragHoldToReel: 'Hold to reel',
    dragHoldToReelHint: 'Hold to reel in against the fish',
    dragReeling: 'Reeling…',
    dragLookInside: 'Look inside',
    dragCameraGroupAria: 'Fight camera',
    dragViewFight: 'Fight view',
    dragViewRod: 'Rod bend',
    dragViewFish: 'Watch fish',
    dragViewReel: 'Reel view',
    dragViewInside: 'Washers',
    dragZoomHint: 'Zoom freely with scroll/pinch to inspect rod bend, reel, or fish.',
    dragHookedDistance: 'Hooked distance',
    dragFishDistance: 'Fish distance',
    dragRodBend: 'Rod bend',
    dragRodLabel: 'Emeraldas AIR 83ML rod',
    dragPullLabel: 'Pull',
    dragPeakPullLabel: 'Peak pull',
    dragSpoolLabel: 'Spool',
    dragNetOutLabel: 'Net line out',
    dragNetRetrievedLabel: 'Net retrieved',
    dragGrossSummary: 'Spool gave {out} m while the rotor took up {retrieved} m.',
    dragNote: 'Fish pulls and drag response are illustrative. 1 kgf is about 9.81 N.',
    dragResetFill: 'Reset start fill',
    dragExit: 'Exit drag demo',

    // Drag statuses & accessibility summaries
    dragStatusHolding: 'Holding',
    dragStatusSlipping: 'Slipping',
    dragStatusPaused: 'Paused',
    dragStatusClosingBail: 'Closing bail',
    dragStatusExhausted: 'Line exhausted',
    dragStatusLanded: 'Landed',
    dragStatusEscaped: 'Escaped',
    dragAnnounceSpool: 'Spool {status}',
    dragSummaryNetRetrieved: 'Net line retrieved was ',
    dragSummaryNetOut: 'Net line out was ',
    dragSummaryExhausted: ' The spool emptied.',
    dragSummary: 'Peak pull {peak} kilogram-force. {netLabel}{net} metres.{exhausted}',

    // Drag chart & tooltips
    chartAriaIdle: 'Fish pull and drag threshold. Press Fish pulls to start.',
    chartAriaDone: 'Fish pull and drag threshold over the run. {summary}',
    chartPrompt: 'Press Fish pulls to start',
    chartLegendPull: 'Fish pull',
    chartLegendDrag: 'Drag threshold',
    chartLegendSlip: 'Spool slipping',
    chartTipPull: ' pull at {t} s',
    chartTipThreshold: '{limit} kgf threshold · {status}',
    chartTipLine: '{out} m from spool · {net} m net {dir}',

    // Tension meter labels
    tensionReady: 'Ready',
    tensionEmpty: 'Spool empty!',
    tensionLowSpool: 'Low spool!',
    tensionTearRisk: 'Tentacle tear risk!',
    tensionAtdSlip: 'Smooth ATD slip',
    tensionHighTension: 'High tension',
    tensionSteadyHold: 'Steady hold',
    tensionDragScreaming: 'Drag screaming!',
    tensionHeavyLoad: 'Heavy load',
    tensionNearSlip: 'Near slip',
    tensionHoldingFirm: 'Holding firm',

    // Fight verdicts
    verdictSpooledTitle: 'Spooled!',
    verdictSpooledDetail: 'The spool emptied under a {peak} kgf run. Dial the drag up a notch or start with more braid.',
    verdictTearRiskTitle: 'Too tight for squid!',
    verdictTearRiskDetail: 'At {setting} kgf the spool stayed locked. Soft squid tentacles need smooth ATD slip (try 0.8–2.5 kgf) so jets don’t rip the hook free.',
    verdictLandedCloseTitle: 'Landed at boatside!',
    verdictLandedCloseSquidSlipDetail: 'Brought the catch right to boatside ({dist} m) after cushioning a {peak} kgf jet with {gross} m of smooth ATD slip.',
    verdictLandedCloseSquidDetail: 'Brought the catch right to boatside ({dist} m) while holding steady against a {peak} kgf run.',
    verdictLandedCloseBassSlipDetail: 'Reeled the catch all the way to boatside ({dist} m), absorbing a {peak} kgf surge with {gross} m of ATD slip.',
    verdictLandedCloseBassDetail: 'Reeled the catch all the way to boatside ({dist} m), holding solid against a {peak} kgf surge.',
    verdictLandedTitle: 'Clean catch!',
    verdictGainedNote: ' and gained {gained} m back',
    verdictLandedSquidDetail: 'ATD slipped {gross} m to cushion a {peak} kgf jet{gainedNote} with tentacles intact.',
    verdictLandedBassDetail: 'Smooth ATD slip ({gross} m) tamed a {peak} kgf surge{gainedNote}.',
    verdictLockedTitle: 'Held solid',
    verdictLockedBassDetail: 'Drag held a {peak} kgf surge cleanly without giving line.',
    verdictLockedSquidDetail: 'Held {peak} kgf on a gentle run. Ease the drag slightly to watch the ATD washers cushion a harder jet.',

    // Fight challenge HUD, stress meter, GTA Wasted & Victory overlays
    dragStressLabel: 'Hook & line stress',
    dragStressSafe: 'Safe',
    dragStressWarn: 'Straining',
    dragStressCritical: 'BREAKING!',
    hudHoldDrag: 'Fish surging — let ATD drag work',
    hudReelNow: 'Fish resting — HOLD TO REEL!',
    hudTelegraph: 'Incoming surge — RELEASE REEL!',
    hudStopReeling: 'STOP REELING! Fish is pushing!',
    hudDragTight: 'DRAG TOO TIGHT! Ease the drag!',
    hudHighStick: 'LOWER ROD! High-sticking tip risk!',
    hudRaiseRod: 'RAISE ROD! Pointing too low — no cushion!',
    hudSlackLine: 'SLACK LINE! Reel as you lower the rod!',
    hudLowSpool: 'LOW SPOOL! Almost out of braid!',
    rodPitchShort: 'Rod',
    rodPitchHudAria: 'Rod elevation control',
    rodPitchTrackAria: 'Rod pitch angle',
    rodRaiseAria: 'Raise rod',
    rodRaiseTitle: 'Raise rod (W / ↑)',
    rodLowerAria: 'Lower rod',
    rodLowerTitle: 'Lower rod (S / ↓)',
    rodPumpBtn: 'Pump',
    rodPumpingShort: 'Lifting',
    rodPumpHold: 'Pump rod',
    rodPumping: 'Pumping…',
    rodPumpHint: 'Hold to lift the rod to 58°, release to lower while reeling',
    rodPitchHint: 'Raise / lower rod with W / S (↑ / ↓) or the left lever — lift to cushion surges, drop & reel to pump faster.',
    rodZoneLow: 'Too low',
    rodZoneMid: 'Wind down',
    rodZoneSweet: 'Cushion',
    rodZoneWarn: 'Steep',
    rodZoneHigh: 'High-stick!',
    pumpCalloutSingle: 'CLEAN PUMP! +FAST REEL',
    pumpCalloutCombo: '{count}× PUMP COMBO! +FAST REEL',
    overlayEscapedKicker: 'Catch Lost',
    overlayEscapedTitle: 'ESCAPED',
    failDragTightSquid: 'Drag set too strong — soft tentacles tore free from the Egi!',
    failDragTightBass: 'Drag set too strong — the PE 0.8 leader snapped under the surge!',
    failReeledPush: 'You reeled while the catch was pushing — the hook ripped loose!',
    failHighStick: 'You high-sticked the ML blank past 75° under load — the tip overloaded and lost the catch!',
    failRodTooLow: 'Rod pointed straight at the fish during a surge — zero blank cushion ripped the hook loose!',
    failSlackLine: 'You dropped the rod fast without reeling — slack line let the catch shake the hook!',
    failSpooled: 'The spool emptied completely — the fish stripped all your braid!',
    tipDragTightSquid: 'Tip: Keep drag around 0.8–2.0 kgf so the ATD washers cushion squid jets.',
    tipDragTightBass: 'Tip: Keep drag under 4.2 kgf on this ML rod & PE 0.8 braid so the spool can slip.',
    tipReeledPush: 'Tip: Release Hold to reel during surges — winch in only when the fish rests!',
    tipHighStick: 'Tip: Keep the rod between 35° and 65° under load so the progressive mid-blank absorbs the pull.',
    tipRodTooLow: 'Tip: Raise the rod into the emerald 35°–65° cushion zone whenever the catch surges.',
    tipSlackLine: 'Tip: Always hold Reel (Space) while lowering the rod after a pump to keep the braid tight.',
    tipSpooled: 'Tip: Dial the drag up slightly or start with more braid on the spool.',
    overlayWonKicker: 'Catch Landed at the Rod',
    overlayWonTitle: 'VICTORY',
    overlayWonReason: 'You tamed the {species} and brought it right up to the Emeraldas AIR 83ML!',
    overlayWonTip: 'Masterful drag control — smooth ATD slip on surges and clean retrieves on rests.',
    overlayStatPeak: 'Peak pull',
    overlayStatMaxDist: 'Farthest run',
    overlayStatTime: 'Fight time',
    overlayRetry: 'Try again',
    overlayFightAgain: 'Fight again',
    overlayInspect: 'Inspect 3D',

    // Multi-reel selector & Shimano Stella SW 14000XG (STL-SW14000XG) Red Tuna Casting
    selectorHeading: 'Choose your reel',
    selectorLead: 'Select a spinning reel to inspect its 3D internals and launch its dedicated drag & fighting simulation.',
    selectorEgingDesc: 'Coastal Eging · Finesse ATD Type-L drag tuned for squid, big squid & sea bass.',
    selectorTunaDesc: 'Offshore Tuna Casting · 25 kgf X-Tough & HeatSink Drag built for topwater poppers and 40 / 80 / 120 kg Red Tuna.',
    selectorLineCap: 'PE capacity',
    selectorPairedRod: 'Paired rod',
    selectorInspect3D: 'Inspect 3D Reel',
    selectorStartEging: 'Launch Eging Demo',
    selectorStartTuna: 'Launch Tuna Casting',
    selectorCloseAria: 'Return to active reel',
    btnReels: 'Reels',
    btnReelsTitle: 'Switch between Emeraldas Air and Stella SW 14000XG',
    pageTitleStella: 'Stella SW 14000XG — Interactive 3D Reel Lab',
    eyebrowBrandStella: 'Shimano · Offshore Casting Reel',
    eyebrowTechStella: 'X-Tough · HeatSink',
    heroSubtitleStella: 'STL-SW14000XG · S-ARB · interactive 3D teardown',
    disclaimerNoteStella: 'Shimano STL-SW14000XG schematic ratings appear above. The model groups parts for teaching and uses estimated dimensions and motion.',
    dockHagane: 'Hagane Body',
    btnDragTuna: 'Tuna casting',
    exploreLeadStella: '{count} offshore parts from Shimano schematic STL-SW14000XG in 1:1 scale — click any component or use the parts list to explore.',
    exploreControlsStella: 'Drag the handle to crank the 6.2 : 1 XG Drive Gear, turn on X-ray or Cut to inspect the Worm Shaft & Hagane drivetrain, or launch Tuna Casting to fight 40, 80, and 120 kg Red Tuna.',
    exploreHintStella: 'Use Strip down to disassemble all 11 schematic assemblies, or open Reels in the top bar anytime to switch back to the Daiwa Emeraldas Air.',
    stripIntroLeadStella: '11 steps from the waterproof Drag Knob (#19521) down to the Worm Shaft (#19585), Idle Gears, and Hagane Drive Gear (#21183).',
    stripDiagramStella: 'Follow the official Shimano STL-SW14000XG (51SF24U143X) architecture step by step, or open the',
    stripDiagramStellaLink: 'official Shimano STL-SW14000XG schematic PDF',
    dragKickerTuna: 'Offshore topwater casting',
    dragTitleTuna: 'Red Tuna Casting & X-Tough Drag',
    dragLeadTuna: 'Cast a topwater popper to trigger a surface blowup. Survive 2–3 violent alternating horizontal runs & vertical dives before pumping the exhausted tuna up from its boatside death-circles.',
    dragCastDistance: 'Cast distance',
    dragCastPopper: 'Cast popper & strike',
    dragCastingNow: 'Popper in flight…',
    hudCastingPopper: 'POPPER CAST OUT — WORKING THE SURFACE…',
    hudTunaBlowup: 'SURFACE BLOWUP! RED TUNA ON — HOLD ON!',
    hudHoldDragStella: 'Red Tuna surging — let X-Tough drag work',
    hudTunaHorizontal: 'HORIZONTAL RUN! Let X-Tough drag strip line!',
    hudTunaDive: 'VERTICAL DIVE! Sounding deep — cushion with the rod!',
    hudTunaCircling: 'TUNA EXHAUSTED — CIRCLING BELOW BOAT! PUMP & REEL!',
    hudTunaCircleRush: 'BOATSIDE RUSH! Short burst under the rod — pause reeling!',
    tunaPhaseLabel: 'Behavior',
    tunaDepthLabel: 'Depth',
    tunaStaminaLabel: 'Stamina',
    tunaPhaseReady: 'Ready to cast',
    tunaPhaseCasting: 'Popper cast',
    tunaPhaseHorizontal: 'Horizontal run',
    tunaPhaseDive: 'Vertical dive',
    tunaPhaseRest: 'Brief breather',
    tunaPhaseCircling: 'Death-circling',
    tunaPhaseCircleRush: 'Boatside rush',
    failDragTightTuna: 'Drag set too strong — the PE 6 leader parted or pulled the treble hooks during the Red Tuna’s run!',
    tipDragTightTuna: 'Tip: Set X-Tough Drag around 10–14 kgf for 40 kg, 13–18 kgf for 80 kg, or 16–22 kgf for 120 kg Red Tuna so the HeatSink spool can slip cleanly.',
    overlayWonReasonTuna: 'You survived the runs and deep dives, pumped the {species} up from its death-circles, and brought it alongside the Shimano Ocea Plugger S82XH!',
  }),

  fr: Object.freeze({
    // Page & header
    pageTitle: 'Emeraldas Air — Atelier 3D interactif',
    canvasAria: 'Modèle 3D interactif du moulinet. Utilisez la liste des pièces pour orienter la caméra sur un composant.',
    eyebrowBrand: 'Daiwa · Moulinet eging',
    eyebrowTech: 'ATD Type-L',
    heroSubtitle: 'PC LT2500-H · 2025 · éclaté 3D interactif',
    specsAria: 'Caractéristiques clés',
    specWeight: 'Poids',
    specGearRatio: 'Ratio',
    specRetrieve: 'Récupération',
    specMaxDrag: 'Frein max',
    specBearings: 'Roulements',

    // Topbar, theme & language switcher
    topbarAria: 'Progression, thème et langue',
    btnBadgesTitle: 'Voir les pièces découvertes, badges et raccourcis',
    badgesCountAria: 'Badges débloqués',
    btnThemeTitle: 'Basculer entre les thèmes Mer de nuit et Carte marine (T)',
    themeDark: 'Mer de nuit',
    themeLight: 'Carte marine',
    langSwitchTitle: 'Changer de langue EN / FR (L)',
    langSwitchAria: 'Changer de langue (English / Français)',
    langLabel: 'FR',
    langName: 'Français',

    // Field Log & Quick Keys
    fieldLogAria: 'Progression et badges',
    fieldLogKicker: 'Atelier interactif',
    fieldLogTitle: 'Carnet de bord',
    catchChipTitle: 'Prises ramenées en démo frein',
    catchUnit: 'prises',
    closeFieldLogAria: 'Fermer le carnet de bord',
    partsDiscovered: '{count} / {total} pièces découvertes',
    badgesGridAria: 'Badges de réussite',
    kbdSheetAria: 'Raccourcis clavier',
    kbdTitle: 'Raccourcis',
    kbdCamera: 'Caméra',
    kbdWind: 'Mouliner',
    kbdRodPitch: 'Angle canne',
    kbdXray: 'Rayons X',
    kbdDrag: 'Frein',
    kbdTheme: 'Thème',
    kbdLang: 'Langue',
    kbdReset: 'Réinit.',
    kbdSpace: 'Espace',
    resetProgress: 'Réinitialiser la progression',
    badgeUnlocked: 'Badge débloqué',

    // Camera dock presets
    dockAria: 'Vues caméra rapides',
    dockHero: 'Ensemble',
    dockSpool: 'Bobine',
    dockMq: 'Bâti MQ',
    dockCutaway: 'Coupe',
    dockFight: 'Cam combat',
    dockRod: 'Courbure',
    dockFish: 'Cam poisson',

    // Side panel & main controls
    panelAria: 'Pièces du moulinet',
    btnHome: 'Vue globale',
    btnSpin: 'Tourner manivelle',
    btnStep: 'Un tour',
    btnStepTurning: 'Rotation…',
    btnXray: 'Rayons X',
    btnPins: 'Repères',
    btnBailOpen: 'Ouvrir pick-up',
    btnBailClose: 'Fermer pick-up',
    btnCast: 'Lancer 5 m',
    btnCastStop: 'Arrêter lancer',
    btnStrip: 'Démontage',
    btnDrag: 'Démo frein',
    btnSound: 'Son',
    sliderExplode: 'Éclaté',
    sliderCut: 'Coupe',
    sliderSpeed: 'Vitesse',
    speedOutput: '{speed} tr/s manivelle',
    motionReadoutAria: 'Cinématique du moulinet',
    dirIn: 'rentré',
    dirOut: 'sorti',
    pickupReadout: '{pickup} cm/tour à ce remplissage · {speed} cm/s{dir}',
    drivetrainReadout: 'Manivelle {handle} tr · Rotor {rotor} tr · Bobine {spool} mm',
    disclaimerNote: 'Les données Daiwa figurent ci-dessus. Le modèle regroupe les pièces à visée pédagogique avec des cotes et mouvements estimés.',

    // Line chip & tooltips
    resetLine: 'Réinitialiser le fil',
    lineEmpty: 'Bobine vide',
    lineFull: 'Bobine pleine · {cap} m',
    lineOnSpool: 'Fil sur bobine {m} m · prochaine couleur dans {next} m',
    braidLabel: 'Tresse multicolore PE',
    tipAntiReverse: 'Anti-retour infini : la manivelle ne tourne qu’en avant',
    tipDragToWind: '{name} · glisser pour mouliner',
    webglFail: 'Ce navigateur n’a pas pu démarrer WebGL : le modèle 3D ne peut pas s’afficher.',

    // Explore & part detail
    exploreKicker: 'Explorer',
    exploreTitle: 'Choisir une pièce',
    exploreLead: 'Cliquez sur une pièce du moulinet ou sélectionnez-la ci-dessous pour centrer la caméra. Utilisez Éclaté pour séparer les {count} composants façon vue éclatée.',
    exploreControls: 'Molette ou pincement pour zoomer vers le curseur. Glissez pour orbiter. Clic droit ou deux doigts pour déplacer la vue. Faites tourner la manivelle ou la poignée à la main.',
    exploreHint: 'Utilisez la barre inférieure (ou touches 1–4) pour des vues macro rapides, ou lancez Démo frein pour combattre un calamar ou un bar en 3D au bout de la ligne.',
    partNumber: 'N° {num} · {group}',
    approxSizeLabel: 'Taille approx.',

    // Strip-down panel
    stripKicker: 'Démontage',
    stripStepKicker: 'Démontage · Étape {step} sur {total}',
    stripIntroTitle: 'Explorer les sous-ensembles',
    stripIntroLead: 'Parcourez un démontage pédagogique étape par étape. Cliquez sur une pièce pour comprendre son rôle.',
    stripDiagramPre: 'Consultez ',
    stripDiagramLink: 'la vue éclatée officielle Daiwa',
    stripDiagramPost: ' pour identifier les références exactes des pièces détachées.',
    stripBack: 'Précédent',
    stripStart: 'Commencer',
    stripNext: 'Suivant',
    stripReassemble: 'Remonter',
    stripExit: 'Quitter',

    // Drag demo panel & controls
    dragKicker: 'Démo frein · Combat en direct',
    dragTitle: 'Réglez le frein, menez le combat',
    dragLead: 'Choisissez une espèce, ajustez votre frein ATD et observez le calamar ou le bar tirer sur la tresse tandis que la bobine cède du fil en cliquetant.',
    dragLabel: 'Frein',
    dragValue: '{kg} kgf',
    dragValueAria: '{kg} kilogramme-force bobine pleine',
    dragFillHint: 'Réglage = force bobine pleine. Plus la bobine se vide, plus il faut de traction pour atteindre le même couple.',
    dragStartingFill: 'Remplissage initial',
    dragFillCurrent: 'Actuel · {m} m',
    dragFishGroupAria: 'Espèce',
    dragFishPulls: 'Départ poisson',
    dragStartFight: 'Lancer le combat',
    dragNextSurge: 'Relancer un rush',
    dragWindHandle: 'Mouliner',
    dragHoldToReel: 'Mouliner (maintenir)',
    dragHoldToReelHint: 'Maintenir pour mouliner face à la prise',
    dragReeling: 'Récupération…',
    dragLookInside: 'Voir l’intérieur',
    dragCameraGroupAria: 'Caméra de combat',
    dragViewFight: 'Vue combat',
    dragViewRod: 'Courbure',
    dragViewFish: 'Voir poisson',
    dragViewReel: 'Vue moulinet',
    dragViewInside: 'Rondelles',
    dragZoomHint: 'Zoomez librement (molette/pincement) pour observer la canne, le moulinet ou le poisson.',
    dragHookedDistance: 'Distance au ferrage',
    dragFishDistance: 'Distance du poisson',
    dragRodBend: 'Courbure canne',
    dragRodLabel: 'Canne Emeraldas AIR 83ML',
    dragPullLabel: 'Traction',
    dragPeakPullLabel: 'Pic de traction',
    dragSpoolLabel: 'Bobine',
    dragNetOutLabel: 'Fil sorti net',
    dragNetRetrievedLabel: 'Fil repris net',
    dragGrossSummary: 'La bobine a cédé {out} m pendant que le rotor a repris {retrieved} m.',
    dragNote: 'La traction et la réponse du frein sont illustratives. 1 kgf équivaut à environ 9,81 N.',
    dragResetFill: 'Réinit. fil',
    dragExit: 'Quitter démo frein',

    // Drag statuses & accessibility summaries
    dragStatusHolding: 'En tenue',
    dragStatusSlipping: 'Frein glisse',
    dragStatusPaused: 'En pause',
    dragStatusClosingBail: 'Fermeture pick-up',
    dragStatusExhausted: 'Bobine vidée',
    dragStatusLanded: 'Au bord',
    dragStatusEscaped: 'Échappé',
    dragAnnounceSpool: 'Bobine : {status}',
    dragSummaryNetRetrieved: 'Fil repris net : ',
    dragSummaryNetOut: 'Fil sorti net : ',
    dragSummaryExhausted: ' La bobine s’est vidée.',
    dragSummary: 'Pic de traction {peak} kilogramme-force. {netLabel}{net} mètres.{exhausted}',

    // Drag chart & tooltips
    chartAriaIdle: 'Traction du poisson et seuil de frein. Cliquez sur Départ poisson pour lancer.',
    chartAriaDone: 'Traction du poisson et seuil de frein durant le combat. {summary}',
    chartPrompt: 'Cliquez sur Départ poisson',
    chartLegendPull: 'Traction',
    chartLegendDrag: 'Seuil de frein',
    chartLegendSlip: 'Glissement bobine',
    chartTipPull: ' de traction à {t} s',
    chartTipThreshold: 'seuil {limit} kgf · {status}',
    chartTipLine: '{out} m sortis bobine · {net} m net {dir}',

    // Tension meter labels
    tensionReady: 'Prêt',
    tensionEmpty: 'Bobine vide !',
    tensionLowSpool: 'Bobine presque vide !',
    tensionTearRisk: 'Risque de déchirure !',
    tensionAtdSlip: 'Frein ATD fluide',
    tensionHighTension: 'Forte tension',
    tensionSteadyHold: 'Tension régulière',
    tensionDragScreaming: 'Le frein chante !',
    tensionHeavyLoad: 'Forte charge',
    tensionNearSlip: 'Limite du frein',
    tensionHoldingFirm: 'Tenue ferme',

    // Fight verdicts
    verdictSpooledTitle: 'Bobine vidée !',
    verdictSpooledDetail: 'La bobine s’est vidée sous un rush de {peak} kgf. Resserrez un peu le frein ou partez avec plus de tresse.',
    verdictTearRiskTitle: 'Frein trop serré pour le calamar !',
    verdictTearRiskDetail: 'À {setting} kgf, la bobine est restée bloquée. Les tentacules fragiles du calamar exigent un frein ATD fluide (essayez 0,8–2,5 kgf) pour éviter de décrocher.',
    verdictLandedCloseTitle: 'Prise ramenée au bord !',
    verdictLandedCloseSquidSlipDetail: 'Prise ramenée au bord ({dist} m) après avoir amorti un jet de {peak} kgf avec {gross} m de frein ATD fluide.',
    verdictLandedCloseSquidDetail: 'Prise ramenée au bord ({dist} m) en maîtrisant sans faiblir un départ de {peak} kgf.',
    verdictLandedCloseBassSlipDetail: 'Prise ramenée jusqu’au bord ({dist} m), en absorbant un rush de {peak} kgf avec {gross} m de frein ATD.',
    verdictLandedCloseBassDetail: 'Prise ramenée jusqu’au bord ({dist} m), en tenant fermement face à un rush de {peak} kgf.',
    verdictLandedTitle: 'Belle prise !',
    verdictGainedNote: ' et repris {gained} m de ligne',
    verdictLandedSquidDetail: 'Le frein ATD a cédé {gross} m pour amortir un jet de {peak} kgf{gainedNote}, tentacules intacts.',
    verdictLandedBassDetail: 'Un frein ATD fluide ({gross} m) a maîtrisé un rush de {peak} kgf{gainedNote}.',
    verdictLockedTitle: 'Tenue impeccable',
    verdictLockedBassDetail: 'Le frein a encaissé un rush de {peak} kgf sans céder de fil.',
    verdictLockedSquidDetail: 'Tenue à {peak} kgf sur une traction modérée. Desserrez légèrement le frein pour observer les rondelles ATD amortir un jet plus puissant.',

    // Fight challenge HUD, stress meter, GTA Wasted & Victory overlays
    dragStressLabel: 'Tension ligne / hameçon',
    dragStressSafe: 'Sûr',
    dragStressWarn: 'Limite',
    dragStressCritical: 'RUPTURE !',
    hudHoldDrag: 'Rush en cours — laissez travailler le frein',
    hudReelNow: 'Poisson calme — MAINTENEZ POUR MOULINER !',
    hudTelegraph: 'Rush imminent — LÂCHEZ LA MANIVELLE !',
    hudStopReeling: 'STOP ! Ne moulinez pas pendant le rush !',
    hudDragTight: 'FREIN TROP SERRÉ ! Desserrez le frein !',
    hudHighStick: 'BAISSEZ LA CANNE ! Risque de casse scion !',
    hudRaiseRod: 'LEVEZ LA CANNE ! Trop basse — aucun amorti !',
    hudSlackLine: 'LIGNE DÉTENDUE ! Moulinez en baissant !',
    hudLowSpool: 'BOBINE PRESQUE VIDE !',
    rodPitchShort: 'Canne',
    rodPitchHudAria: 'Réglage de l’angle de canne',
    rodPitchTrackAria: 'Angle d’élévation de la canne',
    rodRaiseAria: 'Lever la canne',
    rodRaiseTitle: 'Lever la canne (W / ↑)',
    rodLowerAria: 'Baisser la canne',
    rodLowerTitle: 'Baisser la canne (S / ↓)',
    rodPumpBtn: 'Pomper',
    rodPumpingShort: 'Levé',
    rodPumpHold: 'Pomper canne',
    rodPumping: 'Pompage…',
    rodPumpHint: 'Maintenez pour lever la canne à 58°, relâchez pour baisser en moulinant',
    rodPitchHint: 'Levez / baissez la canne avec W / S (↑ / ↓) ou le levier à gauche — levez pour amortir les rushs, baissez en moulinant pour pomper plus vite.',
    rodZoneLow: 'Trop bas',
    rodZoneMid: 'Récup.',
    rodZoneSweet: 'Amorti',
    rodZoneWarn: 'Raide',
    rodZoneHigh: 'Canne haute !',
    pumpCalloutSingle: 'BEAU POMPAGE ! +RÉCUP.',
    pumpCalloutCombo: 'COMBO {count}× POMPAGE ! +RÉCUP.',
    overlayEscapedKicker: 'Prise perdue',
    overlayEscapedTitle: 'ÉCHAPPÉ',
    failDragTightSquid: 'Frein trop serré — les tentacules se sont déchirés de la turlutte !',
    failDragTightBass: 'Frein trop serré — la tresse PE 0.8 a cassé sous le rush !',
    failReeledPush: 'Vous avez mouliné pendant le rush — l’hameçon s’est décroché !',
    failHighStick: 'Angle excessif au-delà de 75° sous tension — le scion a saturé et la prise s’est décrochée !',
    failRodTooLow: 'Canne pointée droit vers la prise pendant un rush — sans amorti, l’hameçon s’est arraché !',
    failSlackLine: 'Canne baissée trop vite sans mouliner — le mou dans la tresse a permis à la prise de se décrocher !',
    failSpooled: 'La bobine s’est vidée — le poisson a emporté toute votre tresse !',
    tipDragTightSquid: 'Conseil : Réglez le frein entre 0,8 et 2,0 kgf pour amortir les jets du calamar.',
    tipDragTightBass: 'Conseil : Restez sous 4,2 kgf sur cette canne ML en PE 0.8 pour laisser le frein glisser.',
    tipReeledPush: 'Conseil : Relâchez la manivelle pendant les rushs et moulinez quand le poisson se calme !',
    tipHighStick: 'Conseil : Gardez la canne entre 35° et 65° en force pour laisser le blank absorber la traction.',
    tipRodTooLow: 'Conseil : Levez la canne dans la zone verte 35°–65° dès que le poisson démarre un rush.',
    tipSlackLine: 'Conseil : Maintenez Moulinet (Espace) en baissant la canne après un pompage pour garder la ligne tendue.',
    tipSpooled: 'Conseil : Serrez légèrement le frein ou commencez avec plus de tresse sur la bobine.',
    overlayWonKicker: 'Prise ramenée à la canne',
    overlayWonTitle: 'VICTOIRE',
    overlayWonReason: 'Vous avez maîtrisé ce {species} et l’avez ramené jusqu’à la canne Emeraldas AIR 83ML !',
    overlayWonTip: 'Maîtrise parfaite du frein ATD sur les rushs et récupération propre dans les pauses.',
    overlayStatPeak: 'Pic de traction',
    overlayStatMaxDist: 'Distance max',
    overlayStatTime: 'Durée',
    overlayRetry: 'Réessayer',
    overlayFightAgain: 'Nouveau combat',
    overlayInspect: 'Observer en 3D',

    // Multi-reel selector & Shimano Stella SW 14000XG (STL-SW14000XG) Red Tuna Casting
    selectorHeading: 'Choisissez votre moulinet',
    selectorLead: 'Sélectionnez un moulinet spinning pour explorer sa mécanique 3D et lancer sa simulation de frein et de combat dédiée.',
    selectorEgingDesc: 'Eging côtier · Frein fin ATD Type-L calibré pour le calamar, le gros calamar et le bar.',
    selectorTunaDesc: 'Lancer au thon hauturier · Frein X-Tough 25 kgf & HeatSink conçus pour les poppers de surface et le thon rouge 40 / 80 / 120 kg.',
    selectorLineCap: 'Capacité PE',
    selectorPairedRod: 'Canne associée',
    selectorInspect3D: 'Explorer en 3D',
    selectorStartEging: 'Démo Eging',
    selectorStartTuna: 'Lancer au Thon',
    selectorCloseAria: 'Revenir au moulinet actif',
    btnReels: 'Moulinets',
    btnReelsTitle: 'Basculer entre Emeraldas Air et Stella SW 14000XG',
    pageTitleStella: 'Stella SW 14000XG — Atelier 3D interactif',
    eyebrowBrandStella: 'Shimano · Lancer hauturier',
    eyebrowTechStella: 'X-Tough · HeatSink',
    heroSubtitleStella: 'STL-SW14000XG · S-ARB · éclaté 3D interactif',
    disclaimerNoteStella: 'Caractéristiques du schéma Shimano STL-SW14000XG affichées ci-dessus. Le modèle regroupe les pièces à des fins pédagogiques.',
    dockHagane: 'Bâti Hagane',
    btnDragTuna: 'Lancer thon',
    exploreLeadStella: '{count} pièces issues du schéma Shimano STL-SW14000XG à l’échelle 1:1 — cliquez sur un composant ou utilisez la liste pour explorer.',
    exploreControlsStella: 'Faites tourner la manivelle du ratio 6,2 : 1 XG, activez Rayons X ou Coupe pour observer la vis sans fin et le bâti Hagane, ou lancez Lancer thon pour combattre un thon rouge de 40, 80 ou 120 kg.',
    exploreHintStella: 'Utilisez Démonter pour parcourir les 11 étapes du schéma, ou cliquez sur Moulinets en haut pour revenir au Daiwa Emeraldas Air.',
    stripIntroLeadStella: '11 étapes, du bouton de frein étanche (#19521) jusqu’à la vis sans fin (#19585), les pignons fous et la roue de commande Hagane (#21183).',
    stripDiagramStella: 'Suivez étape par étape l’architecture officielle Shimano STL-SW14000XG (51SF24U143X), ou consultez le',
    stripDiagramStellaLink: 'schéma officiel Shimano STL-SW14000XG (PDF)',
    dragKickerTuna: 'Lancer de surface hauturier',
    dragTitleTuna: 'Thon Rouge & Frein X-Tough',
    dragLeadTuna: 'Lancez un popper pour déclencher l’attaque en surface. Encaissez 2 à 3 rushs violents alternant départs horizontaux et plongées verticales avant de pomper le thon épuisé en cercles sous le bateau.',
    dragCastDistance: 'Distance de lancer',
    dragCastPopper: 'Lancer le popper',
    dragCastingNow: 'Popper en vol…',
    hudCastingPopper: 'POPPER LANCÉ — ANIMATION EN SURFACE…',
    hudTunaBlowup: 'EXPLOSION EN SURFACE ! THON ROUGE FERRÉ !',
    hudHoldDragStella: 'Rush du thon — laissez travailler le frein X-Tough',
    hudTunaHorizontal: 'RUSH HORIZONTAL ! Laissez filer le frein X-Tough !',
    hudTunaDive: 'PLONGÉE VERTICALE ! Sonde profond — amortissez à la canne !',
    hudTunaCircling: 'THON ÉPUISÉ — CERCLES SOUS LE BATEAU ! POMPEZ !',
    hudTunaCircleRush: 'RUSH SOUS LE BATEAU ! Courte accélération — relâchez la manivelle !',
    tunaPhaseLabel: 'Phase',
    tunaDepthLabel: 'Profondeur',
    tunaStaminaLabel: 'Endurance',
    tunaPhaseReady: 'Prêt à lancer',
    tunaPhaseCasting: 'Lancer popper',
    tunaPhaseHorizontal: 'Rush horizontal',
    tunaPhaseDive: 'Plongée verticale',
    tunaPhaseRest: 'Courte pause',
    tunaPhaseCircling: 'Cercles sous bateau',
    tunaPhaseCircleRush: 'Rush sous bateau',
    failDragTightTuna: 'Frein trop serré — le bas de ligne PE 6 a cédé ou les triples se sont ouverts sous le rush du thon rouge !',
    tipDragTightTuna: 'Conseil : Réglez le frein X-Tough vers 10–14 kgf (40 kg), 13–18 kgf (80 kg) ou 16–22 kgf (120 kg) afin que la bobine HeatSink glisse proprement.',
    overlayWonReasonTuna: 'Vous avez maîtrisé les rushs, plongées et cercles de ce {species} jusqu’à la Shimano Ocea Plugger S82XH !',
  }),
});

const FELT_FR = 'Imbibée de graisse de frein, elle glisse contre les rondelles métalliques de part et d’autre. Ce glissement contrôlé produit le freinage.';

export const PARTS_I18N = Object.freeze({
  fr: Object.freeze({
    /* --- Bobine et frein (13) ------------------------------------------- */
    dragKnob: Object.freeze({
      name: 'Bouton de frein',
      text: 'Une barrette polie à gorge centrale sur une face noir mat striée, cerclée d’une lunette argentée crantée. Il se visse en bout d’axe principal et comprime les rondelles dans la bobine : plus on serre, plus la pression et le frein augmentent.',
      facts: Object.freeze([
        Object.freeze(['Frein max annoncé', '10 kgf à la ligne']),
        Object.freeze(['Couple simulé', 'Illustratif']),
      ]),
    }),
    dragSeal: Object.freeze({
      name: 'Joint de bouton de frein',
      text: 'Un joint en caoutchouc sous le bouton qui empêche l’eau de mer et le sable de pénétrer jusqu’aux rondelles de frein.',
    }),
    clip: Object.freeze({
      name: 'Jonc de maintien',
      text: 'Un anneau ressort logé dans une gorge de la bobine qui retient les rondelles de frein en place lorsque le bouton est retiré.',
    }),
    wTop: Object.freeze({
      name: 'Rondelle de frein clavetée',
      text: 'Solidarisée à l’axe principal par son alésage profilé, elle ne peut pas tourner. C’est la première rondelle comprimée par le bouton de frein.',
    }),
    felt1: Object.freeze({
      name: 'Rondelle de frein en feutre',
      text: FELT_FR,
    }),
    wEar: Object.freeze({
      name: 'Rondelle de frein à oreilles',
      text: 'Ses deux ergots s’engagent dans les rainures de la bobine : elle tourne avec la bobine tandis que les rondelles clavetées restent fixes.',
    }),
    felt2: Object.freeze({
      name: 'Rondelle de frein en feutre',
      text: FELT_FR,
    }),
    wKey: Object.freeze({
      name: 'Rondelle de frein clavetée',
      text: 'Une seconde rondelle bloquée sur l’axe principal. L’alternance de rondelles fixes et mobiles multiplie la surface de friction.',
    }),
    felt3: Object.freeze({
      name: 'Rondelle de frein en feutre',
      text: FELT_FR,
    }),
    spool: Object.freeze({
      name: 'Bobine LC-ABS',
      text: 'Une bobine peu profonde taille 2500 LC-ABS dédiée aux tresses fines PE. Sa jupe présente des ajours vert émeraude et un clip-fil Perfect Line Stopper, son moyeu nervuré accueille la tresse et sa cuvette avant loge les rondelles de frein ATD Type-L.',
      facts: Object.freeze([
        Object.freeze(['Capacité', 'PE 0.8 – 200 m']),
        Object.freeze(['Taille', 'LT 2500']),
        Object.freeze(['Technologie', 'Bobine Airdrive LC-ABS']),
      ]),
    }),
    spoolBearing: Object.freeze({
      name: 'Roulements de bobine',
      text: 'Le roulement logé dans la bobine et celui de son support métallique assurent une rotation fluide autour de l’axe principal lorsque le frein se déclenche.',
      facts: Object.freeze([
        Object.freeze(['Support', '2 CRBB']),
      ]),
    }),
    click: Object.freeze({
      name: 'Roue de cliquet de frein',
      text: 'Une roue dentée clavetée sur l’axe derrière la bobine. Un petit cliquet dans la bobine frotte sur ses dents et produit le chant du frein quand du fil sort.',
    }),
    shims: Object.freeze({
      name: 'Cales de bobine',
      text: 'De fines rondelles placées derrière la bobine. En ajouter ou en retirer décale la bobine vers l’avant ou l’arrière et modifie le profil d’enroulement, cylindrique ou conique.',
    }),

    /* --- Rotor et pick-up (14) ------------------------------------------ */
    nut: Object.freeze({
      name: 'Écrou de rotor',
      text: 'Serre le rotor sur le pignon. Le roulement et la bague intégrés à l’écrou guident l’axe principal à l’avant pendant que le rotor tourne.',
    }),
    nutLock: Object.freeze({
      name: 'Plaque d’arrêt d’écrou',
      text: 'Une petite plaque et sa vis qui empêchent l’écrou de rotor de se desserrer sous l’effet des vibrations.',
    }),
    rotor: Object.freeze({
      name: 'Rotor',
      text: 'Tourne autour de la bobine et porte le pick-up. Chaque tour de manivelle lui fait accomplir 5,7 rotations. Ses bras ajourés réduisent l’inertie pour des démarrages et arrêts instantanés.',
      facts: Object.freeze([
        Object.freeze(['Vitesse', '5,7 tours par tour de manivelle']),
        Object.freeze(['Récupération', '80 cm par tour de manivelle']),
        Object.freeze(['Technologie', 'Rotor Airdrive']),
      ]),
    }),
    friction: Object.freeze({
      name: 'Bague de friction du rotor',
      text: 'Un anneau en caoutchouc monté sur le bâti qui freine légèrement le rotor afin qu’il ne tourne pas tout seul lorsque le pick-up est ouvert pour lancer.',
    }),
    lever: Object.freeze({
      name: 'Bras de pick-up',
      text: 'Relie la vis d’articulation au capuchon du galet de pick-up, porte l’ensemble du galet et bascule avec l’anse de panier à l’ouverture du pick-up.',
    }),
    leverScrew: Object.freeze({
      name: 'Vis de bras de pick-up',
      text: 'Vis pivot du bras de pick-up. L’anse de panier bascule autour de l’axe formé par cette vis et celle du support opposé.',
    }),
    collarA: Object.freeze({
      name: 'Bague de galet',
      text: 'Une entretoise côté bras de pick-up qui centre l’ensemble du galet de pick-up.',
    }),
    rollerBearing: Object.freeze({
      name: 'Roulements de galet',
      text: 'Deux roulements à billes traités anticorrosion soutiennent le galet. Des bagues magnétiques étanchéifient l’ensemble pour qu’il tourne librement même sous forte tension.',
      facts: Object.freeze([
        Object.freeze(['Support', '2 CRBB']),
        Object.freeze(['Étanchéité', 'MAGSEALED']),
      ]),
    }),
    roller: Object.freeze({
      name: 'Galet de pick-up',
      text: 'La tresse passe dans la gorge profilée du galet. Il décrit une orbite avec le pick-up tout en tournant sur son propre axe au passage du fil ; le repère clair illustre ce second mouvement.',
    }),
    collarB: Object.freeze({
      name: 'Capuchon de galet',
      text: 'Le capuchon chromé satiné à l’extrémité du galet où se rejoignent l’anse de panier et le bras de pick-up. Son profil lisse guide la tresse sans accroc jusque dans la gorge.',
    }),
    wire: Object.freeze({
      name: 'Anse de panier',
      text: 'Une fine anse tubulaire AIRDRIVE qui dirige proprement la tresse vers le galet. L’ouvrir dégage le passage pour que le fil se libère sans friction de la lèvre LC-ABS au lancer.',
      facts: Object.freeze([
        Object.freeze(['Technologie', 'Pick-up Airdrive']),
      ]),
    }),
    holder: Object.freeze({
      name: 'Support d’anse de panier',
      text: 'Maintient l’autre extrémité de l’anse de panier sur le bras opposé du rotor et pivote avec elle sur sa vis d’articulation.',
    }),
    holderScrew: Object.freeze({
      name: 'Vis de support de pick-up',
      text: 'Fixe le support d’anse de panier sur son bras de rotor, alignée sur le même axe de pivot que la vis du bras de pick-up.',
    }),
    spring: Object.freeze({
      name: 'Ressort de pick-up',
      text: 'Logé dans le bras du rotor, il plaque franchement le pick-up en position ouverte ou fermée. Un levier de rappel referme le pick-up au début de la rotation avant (calage estimé dans ce modèle).',
    }),

    /* --- Bâti et engrenages (16) ---------------------------------------- */
    body: Object.freeze({
      name: 'Bâti Monocoque (MQ), potence et pied',
      text: 'Une coque rigide monobloc qui maintient parfaitement l’alignement des engrenages. La potence et le pied qui s’insère dans le porte-moulinet de la canne forment une seule pièce. Poids total du moulinet : 175 g.',
      facts: Object.freeze([
        Object.freeze(['Poids du moulinet', '175 g']),
        Object.freeze(['Concept', 'LT (Light & Tough)']),
      ]),
    }),
    guard: Object.freeze({
      name: 'Coque arrière de protection',
      text: 'Un capot sculpté gris argent satiné protégeant l’arrière du bâti contre les chocs lorsqu’on pose le moulinet sur les rochers ou sur un pont de bateau.',
    }),
    guardScrews: Object.freeze({
      name: 'Vis de coque arrière',
      text: 'Deux vis fixant la coque arrière de protection sur le bâti.',
      facts: Object.freeze([
        Object.freeze(['Quantité', '2']),
      ]),
    }),
    frontPlate: Object.freeze({
      name: 'Plaque de maintien avant',
      text: 'Vissée à l’avant du bâti, elle maintient en place l’anti-retour infini et le roulement avant du pignon.',
    }),
    clutch: Object.freeze({
      name: 'Anti-retour infini',
      text: 'Un roulement unidirectionnel à aiguilles. Ses rouleaux tournent librement à la récupération et se bloquent instantanément en sens inverse pour empêcher tout retour de manivelle : c’est le « +1 » du total de roulements.',
      facts: Object.freeze([
        Object.freeze(['Type', 'Roulement à aiguilles']),
      ]),
    }),
    sleeve: Object.freeze({
      name: 'Douille d’anti-retour',
      text: 'Une bague en acier trempé montée sur le pignon sur laquelle viennent mordre les rouleaux de l’anti-retour. Elle tourne avec le rotor.',
    }),
    bearingPF: Object.freeze({
      name: 'Roulement avant de pignon',
      text: 'Soutient l’avant du pignon. Daiwa équipe le pignon de deux roulements à billes inox.',
    }),
    pinion: Object.freeze({
      name: 'Pignon',
      text: 'La roue de commande entraîne ce pignon creux solidaire du rotor. L’axe principal coulisse dans son alésage avec un jeu sans contact : poussez le curseur Coupe au maximum pour voir cet espace.',
      facts: Object.freeze([
        Object.freeze(['Coupe', 'L’axe coulisse dans le pignon sans le toucher']),
      ]),
    }),
    bearingPR: Object.freeze({
      name: 'Roulement arrière de pignon',
      text: 'Soutient l’arrière du pignon à l’intérieur du bâti.',
    }),
    shaft: Object.freeze({
      name: 'Axe principal',
      text: 'Des guides maintiennent l’axe centré lorsqu’il coulisse à travers le pignon rotatif sans frottement. Sa translation entraîne la bobine et donne aux spires leur croisement alterné.',
      facts: Object.freeze([
        Object.freeze(['Technologie', 'Axe Airdrive']),
      ]),
    }),
    gear: Object.freeze({
      name: 'Roue de commande',
      text: 'La manivelle entraîne cette grande roue dentée dont la denture fait tourner le pignon et le rotor selon le ratio annoncé. Un petit pignon sur le même arbre entraîne la came d’oscillation.',
      facts: Object.freeze([
        Object.freeze(['Ratio annoncé', '5,7 : 1']),
        Object.freeze(['Denture', 'Illustrative']),
        Object.freeze(['Support', '2 roulements à billes']),
      ]),
    }),
    bearingGA: Object.freeze({
      name: 'Roulement de roue de commande (côté flasque)',
      text: 'Logé dans le flasque latéral, il porte la roue de commande côté manivelle.',
    }),
    oring: Object.freeze({
      name: 'Joint torique de flasque',
      text: 'Un joint torique entre le flasque latéral et le bâti qui empêche l’eau de pénétrer dans le boîtier d’engrenages.',
    }),
    plate: Object.freeze({
      name: 'Flasque latéral Monocoque',
      text: 'Un grand flasque circulaire Monocoque (MQ) qui se visse directement dans le bâti comme un couvercle. Il ferme la mécanique, soutient la roue de commande et s’orne d’une bague anodisée vert émeraude.',
    }),
    bearingGB: Object.freeze({
      name: 'Roulement de roue de commande (côté bâti)',
      text: 'Logé dans la paroi fermée du bâti, il porte l’extrémité opposée de la roue de commande.',
    }),
    cap: Object.freeze({
      name: 'Bouchon de manivelle',
      text: 'Obture le côté inutilisé de la roue de commande avec une face argentée tournée et un cerclage vert émeraude. Permutez-le avec la manivelle pour passer en gaucher ou droitier.',
    }),

    /* --- Oscillation (3) ------------------------------------------------ */
    oscGear: Object.freeze({
      name: 'Came d’oscillation',
      text: 'Le petit pignon de la roue de commande fait tourner cette came autour d’un roulement fixe. Son doigt excentré coulisse dans la rainure et imprime à la bobine son va-et-vient.',
      facts: Object.freeze([
        Object.freeze(['Cadence modélisée', '0,55 cycle par tour de manivelle']),
        Object.freeze(['Course modélisée', '13,8 mm bout à bout']),
      ]),
    }),
    slider: Object.freeze({
      name: 'Coulisseau d’oscillation',
      text: 'Le doigt de la came monte et descend dans cette lumière. Sa composante horizontale pousse le coulisseau et l’axe le long de la bobine, en ralentissant naturellement à chaque inversion.',
    }),
    rod: Object.freeze({
      name: 'Guides d’axe et de coulisseau',
      text: 'Des guides fixes assurent une translation parfaitement rectiligne. La bague arrière et le support de l’écrou de rotor centrent l’axe à travers le pignon.',
    }),

    /* --- Manivelle (7) -------------------------------------------------- */
    collar: Object.freeze({
      name: 'Collerette de manivelle',
      text: 'Une bague d’étanchéité placée entre la manivelle et le flasque latéral.',
    }),
    handle: Object.freeze({
      name: 'Manivelle',
      text: 'Un bras usiné en col de cygne de 55 mm qui déporte la poignée bien à l’écart du rotor et du pick-up. Vissée directement dans la roue de commande, elle supprime tout jeu. Le « H » du modèle désigne le ratio rapide 5,7 : 1.',
      facts: Object.freeze([
        Object.freeze(['Longueur', '55 mm']),
        Object.freeze(['Ratio', '5,7 : 1']),
        Object.freeze(['Montage', 'Réversible gauche / droite']),
      ]),
    }),
    knobBearingA: Object.freeze({
      name: 'Roulement interne de poignée',
      text: 'L’un des deux roulements à billes assurant la rotation fluide de la poignée, situé à sa base.',
    }),
    knob: Object.freeze({
      name: 'Poignée EVA Power Round',
      text: 'Une poignée ronde en mousse EVA haute densité offrant une prise sûre même mains mouillées, montée sur deux roulements pour tourner librement sous les doigts.',
      facts: Object.freeze([
        Object.freeze(['Modèle', 'EVA Power Round']),
      ]),
    }),
    knobBearingB: Object.freeze({
      name: 'Roulement externe de poignée',
      text: 'Le second roulement de poignée, logé à l’extrémité sous le capuchon.',
    }),
    knobScrew: Object.freeze({
      name: 'Vis de poignée',
      text: 'Maintient la poignée sur son axe, dissimulée sous le capuchon.',
    }),
    knobCap: Object.freeze({
      name: 'Capuchon de poignée',
      text: 'Un embout argent brossé à chanfrein poli qui ferme la poignée. Ses deux perçages reçoivent un outil à ergots pour le démontage.',
    }),
  }),
});

export const STRIP_STEPS_I18N = Object.freeze({
  fr: Object.freeze([
    Object.freeze({
      t: 'Bouton de frein',
      d: 'Le bouton se visse sur l’axe principal et comprime l’empilement de rondelles de frein. Son joint protège le mécanisme dans la bobine.',
    }),
    Object.freeze({
      t: 'Empilement de frein',
      d: 'Le jonc de maintien retient les rondelles dans la bobine. Sous forte traction, la bobine et la rondelle à oreilles glissent contre les rondelles solidaires de l’axe.',
    }),
    Object.freeze({
      t: 'Bobine et supports',
      d: 'Les roulements assurent une rotation fluide de la bobine lorsque le frein cède. Les cales règlent sa hauteur sur l’axe pour ajuster le profil d’enroulement.',
    }),
    Object.freeze({
      t: 'Pick-up et galet',
      d: 'L’anse de panier guide la tresse vers le galet de pick-up. Deux roulements portent le galet et le ressort maintient le pick-up en position ouverte ou fermée.',
    }),
    Object.freeze({
      t: 'Écrou de rotor',
      d: 'L’écrou serre le rotor sur le pignon. Un roulement et une bague logés près de l’écrou guident l’axe principal.',
    }),
    Object.freeze({
      t: 'Rotor',
      d: 'Le rotor transmet la rotation du pignon au pick-up, qui enroule la tresse autour de la bobine à la récupération.',
    }),
    Object.freeze({
      t: 'Manivelle et poignée',
      d: 'La manivelle se visse directement dans la roue de commande. La poignée ronde EVA tourne librement sur ses deux roulements.',
    }),
    Object.freeze({
      t: 'Anti-retour infini et roulement avant',
      d: 'La roue libre à aiguilles bloque instantanément toute rotation inverse du pignon. Le roulement avant maintient le pignon parfaitement dans l’axe.',
    }),
    Object.freeze({
      t: 'Bâti Monocoque (MQ)',
      d: 'Un flasque latéral vissé et son joint torique ferment le bâti monobloc. Ce flasque porte le roulement externe de la roue de commande.',
    }),
    Object.freeze({
      t: 'Roue de commande',
      d: 'La roue de commande entraîne le pignon et la came d’oscillation. Son second roulement est logé dans la paroi opposée du bâti.',
    }),
    Object.freeze({
      t: 'Axe, pignon et came d’oscillation',
      d: 'La came et le coulisseau déplacent l’axe et la bobine en translation. Le pignon tourne librement autour de l’axe sans le toucher.',
    }),
  ]),
});

const TENSION_CODE_TO_KEY = Object.freeze({
  ready: 'tensionReady',
  empty: 'tensionEmpty',
  'low-spool': 'tensionLowSpool',
  'tear-risk': 'tensionTearRisk',
  'atd-slip': 'tensionAtdSlip',
  'high-tension': 'tensionHighTension',
  'steady-hold': 'tensionSteadyHold',
  'drag-screaming': 'tensionDragScreaming',
  'heavy-load': 'tensionHeavyLoad',
  'near-slip': 'tensionNearSlip',
  'holding-firm': 'tensionHoldingFirm',
});

const DRAG_STATUS_TO_KEY = Object.freeze({
  Holding: 'dragStatusHolding',
  holding: 'dragStatusHolding',
  Slipping: 'dragStatusSlipping',
  slipping: 'dragStatusSlipping',
  Paused: 'dragStatusPaused',
  paused: 'dragStatusPaused',
  'Closing bail': 'dragStatusClosingBail',
  'closing-bail': 'dragStatusClosingBail',
  'Line exhausted': 'dragStatusExhausted',
  exhausted: 'dragStatusExhausted',
  Landed: 'dragStatusLanded',
  landed: 'dragStatusLanded',
  Escaped: 'dragStatusEscaped',
  escaped: 'dragStatusEscaped',
});

function normalizeLang(value) {
  if (typeof value !== 'string') return null;
  const code = value.trim().toLowerCase();
  return SUPPORTED_LANGS.includes(code) ? code : null;
}

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) return explicitStorage;
  try {
    return globalThis && globalThis.localStorage ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

function resolveNavigatorLang(explicitNavLang) {
  if (explicitNavLang !== undefined) return explicitNavLang;
  try {
    const nav = globalThis && globalThis.navigator;
    if (!nav) return '';
    if (typeof nav.language === 'string' && nav.language) return nav.language;
    if (Array.isArray(nav.languages) && typeof nav.languages[0] === 'string') return nav.languages[0];
    return '';
  } catch {
    return '';
  }
}

function fmt1(value) {
  if (typeof value === 'string') return value;
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(1) : '0.0';
}

/**
 * Determines the initial UI language from persisted storage or browser locale.
 *
 * @param {Storage | null} [storage] - Optional storage override (defaults to localStorage)
 * @param {string} [navLang] - Optional BCP-47 locale override (defaults to navigator.language)
 * @returns {'en' | 'fr'}
 */
export function getInitialLang(storage, navLang) {
  const store = resolveStorage(storage);
  if (store && typeof store.getItem === 'function') {
    try {
      const saved = normalizeLang(store.getItem(LANG_STORAGE_KEY));
      if (saved) return saved;
    } catch {
      // Ignore blocked or unavailable storage
    }
  }
  const nav = resolveNavigatorLang(navLang);
  if (typeof nav === 'string' && nav.trim().toLowerCase().startsWith('fr')) {
    return 'fr';
  }
  return 'en';
}

/**
 * Creates a lightweight localization helper bound to a mutable active language.
 *
 * @param {'en' | 'fr'} [initialLang='en']
 */
export function createI18n(initialLang = 'en') {
  let lang = normalizeLang(initialLang) || 'en';

  function getLang() {
    return lang;
  }

  function setLang(nextLang) {
    const normalized = normalizeLang(nextLang);
    if (normalized) lang = normalized;
    return lang;
  }

  function t(key, vars = {}) {
    const dict = STRINGS[lang] || STRINGS.en;
    const template = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : Object.prototype.hasOwnProperty.call(STRINGS.en, key)
        ? STRINGS.en[key]
        : String(key);
    if (!vars || typeof template !== 'string') return template;
    return template.replace(/\{(\w+)\}/g, (match, name) => (
      Object.prototype.hasOwnProperty.call(vars, name) && vars[name] !== undefined && vars[name] !== null
        ? String(vars[name])
        : match
    ));
  }

  function groupLabel(groupId) {
    const dict = GROUPS_I18N[lang] || GROUPS_I18N.en;
    return dict[groupId] || GROUPS_I18N.en[groupId] || String(groupId || '');
  }

  function fishName(species) {
    const dict = FISH_I18N[lang] || FISH_I18N.en;
    return dict[species] || FISH_I18N.en[species] || String(species || '');
  }

  function braidName(index) {
    const names = BRAID_I18N[lang] || BRAID_I18N.en;
    return names[index] ?? BRAID_I18N.en[index] ?? '';
  }

  function badgeCopy(badgeId) {
    const dict = BADGES_I18N[lang] || BADGES_I18N.en;
    const entry = dict[badgeId] || BADGES_I18N.en[badgeId];
    return entry ? { title: entry.title, desc: entry.desc } : { title: String(badgeId || ''), desc: '' };
  }

  function partCopy(id, enInfo, reelId = 'emeraldas-air') {
    const enFacts = Array.isArray(enInfo?.facts) ? enInfo.facts : [];
    if (lang !== 'fr') {
      return {
        name: enInfo?.name ?? '',
        text: enInfo?.text ?? '',
        facts: enFacts.map(([k, v]) => [k, v]),
      };
    }

    const approxLabel = STRINGS.fr.approxSizeLabel;
    if (reelId && reelId !== 'emeraldas-air') {
      return {
        name: enInfo?.name ?? '',
        text: enInfo?.text ?? '',
        facts: enFacts.map(([k, v]) => [k === 'Approx. size' ? approxLabel : k, v]),
      };
    }

    const fr = PARTS_I18N.fr[id];
    if (!fr) {
      return {
        name: enInfo?.name ?? '',
        text: enInfo?.text ?? '',
        facts: enFacts.map(([k, v]) => [k === 'Approx. size' ? approxLabel : k, v]),
      };
    }

    const frStatic = Array.isArray(fr.facts) ? fr.facts.map(([k, v]) => [k, v]) : [];
    const approxEntries = enFacts
      .filter(([k]) => k === 'Approx. size')
      .map(([, v]) => [approxLabel, v]);

    const facts = frStatic.length
      ? [...frStatic, ...approxEntries]
      : enFacts.map(([k, v]) => [k === 'Approx. size' ? approxLabel : k, v]);

    return {
      name: fr.name,
      text: fr.text,
      facts,
    };
  }

  function stripStepCopy(index, enStep, reelId = 'emeraldas-air') {
    if (lang === 'fr' && (!reelId || reelId === 'emeraldas-air')) {
      const fr = STRIP_STEPS_I18N.fr[index];
      if (fr) return { t: fr.t, d: fr.d };
    }
    return enStep ? { t: enStep.t, d: enStep.d } : { t: '', d: '' };
  }

  function tensionLabel(code) {
    const key = TENSION_CODE_TO_KEY[code];
    return key ? t(key) : String(code ?? '');
  }

  function dragStatusLabel(status) {
    const key = DRAG_STATUS_TO_KEY[status];
    return key ? t(key) : String(status ?? '');
  }

  function verdictCopy(verdict) {
    if (!verdict || typeof verdict !== 'object') {
      return { title: '', detail: '' };
    }
    const code = verdict.code;
    const p = verdict.params && typeof verdict.params === 'object' ? verdict.params : verdict;
    const species = p.species || verdict.species;
    const isSquid = p.squid !== undefined
      ? Boolean(p.squid)
      : (species === 'squid' || species === 'bigsquid');
    const peak = fmt1(p.peak ?? p.peakPull ?? 0);
    const setting = fmt1(p.setting ?? p.dragSetting ?? 0);
    const grossNum = Number(p.gross ?? p.grossOut ?? 0) || 0;
    const gross = fmt1(p.gross ?? p.grossOut ?? 0);
    const netNum = Number(p.net ?? p.netOut ?? 0) || 0;
    const gainedNum = p.gained !== undefined
      ? Math.max(0, Number(p.gained) || 0)
      : (netNum < -0.05 ? Math.abs(netNum) : 0);
    const dist = fmt1(p.fishDist ?? p.fishDistM ?? p.dist ?? 0);

    if (code === 'spooled') {
      return {
        title: t('verdictSpooledTitle'),
        detail: t('verdictSpooledDetail', { peak }),
      };
    }

    if (code === 'tear-risk') {
      return {
        title: t('verdictTearRiskTitle'),
        detail: t('verdictTearRiskDetail', { setting }),
      };
    }

    if (code === 'landed-close') {
      const slipped = grossNum >= 0.05;
      const detailKey = isSquid
        ? (slipped ? 'verdictLandedCloseSquidSlipDetail' : 'verdictLandedCloseSquidDetail')
        : (slipped ? 'verdictLandedCloseBassSlipDetail' : 'verdictLandedCloseBassDetail');
      return {
        title: t('verdictLandedCloseTitle'),
        detail: t(detailKey, { dist, gross, peak }),
      };
    }

    if (code === 'landed') {
      const gainedNote = gainedNum > 0.05 ? t('verdictGainedNote', { gained: fmt1(gainedNum) }) : '';
      return {
        title: t('verdictLandedTitle'),
        detail: t(isSquid ? 'verdictLandedSquidDetail' : 'verdictLandedBassDetail', {
          gross,
          peak,
          gainedNote,
        }),
      };
    }

    if (code === 'locked') {
      return {
        title: t('verdictLockedTitle'),
        detail: t(species === 'bass' ? 'verdictLockedBassDetail' : 'verdictLockedSquidDetail', { peak }),
      };
    }

    return {
      title: verdict.title || '',
      detail: verdict.detail || '',
    };
  }

  return {
    getLang,
    setLang,
    t,
    groupLabel,
    fishName,
    braidName,
    badgeCopy,
    partCopy,
    stripStepCopy,
    tensionLabel,
    dragStatusLabel,
    verdictCopy,
  };
}
