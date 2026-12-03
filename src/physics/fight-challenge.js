/**
 * Pure, DOM-free fight challenge state machine for the Emeraldas Air Drag Demo.
 *
 * Models authentic angling failure & victory rules:
 *  - Drag set too tight while the catch surges (tentacle tear on squid, PE 0.8 leader snap on sea bass)
 *  - Reeling against an actively pushing / drag-stripping fish (hook pull / shock break-off)
 *  - Emptying the spool (spooled)
 *  - Winning ONLY by bringing the catch all the way to the rod (<= LANDED_DIST_M)
 *
 * Also drives fair multi-round fight pacing (surge -> rest window -> amber telegraph -> next surge)
 * so every surge resumes strictly from where the fish stopped.
 */

export const LANDED_DIST_M = 0.5;
// Human-reaction grace window (s) at the start of a surge so releasing Reel promptly never feels cheap
export const SURGE_REACTION_GRACE_S = 0.22;

export function isTunaSpecies(species) {
  return species === 'tuna40' || species === 'tuna80' || species === 'tuna120';
}

export const SPECIES_LIMITS = Object.freeze({
  squid: Object.freeze({
    safeDragMaxKgf: 1.15,
    lockedPullMinKgf: 0.78,
    pushThresholdKgf: 0.55,
    restDurationS: 3.8,
    telegraphDurationS: 0.75,
  }),
  bigsquid: Object.freeze({
    safeDragMaxKgf: 2.35,
    lockedPullMinKgf: 1.55,
    pushThresholdKgf: 1.05,
    restDurationS: 3.6,
    telegraphDurationS: 0.75,
  }),
  bass: Object.freeze({
    safeDragMaxKgf: 4.5,
    lockedPullMinKgf: 3.1,
    pushThresholdKgf: 1.65,
    restDurationS: 3.4,
    telegraphDurationS: 0.75,
  }),
  tuna40: Object.freeze({
    safeDragMaxKgf: 15.5,
    lockedPullMinKgf: 10.5,
    pushThresholdKgf: 6.2,
    restDurationS: 3.6,
    telegraphDurationS: 0.85,
    maxRuns: 2,
    maxCircleRushes: 2,
    circleRushIntervalS: 5.0,
    diveDepthM: 28,
    circlePullKgf: 4.8,
    circleOmega: 1.35,
    staminaPerRun: 48,
  }),
  tuna80: Object.freeze({
    safeDragMaxKgf: 20.5,
    lockedPullMinKgf: 14.0,
    pushThresholdKgf: 8.0,
    restDurationS: 3.4,
    telegraphDurationS: 0.85,
    maxRuns: 3,
    maxCircleRushes: 3,
    circleRushIntervalS: 4.6,
    diveDepthM: 44,
    circlePullKgf: 7.4,
    circleOmega: 1.05,
    staminaPerRun: 34,
  }),
  tuna120: Object.freeze({
    safeDragMaxKgf: 24.0,
    lockedPullMinKgf: 17.5,
    pushThresholdKgf: 9.8,
    restDurationS: 3.2,
    telegraphDurationS: 0.85,
    maxRuns: 3,
    maxCircleRushes: 3,
    circleRushIntervalS: 4.3,
    diveDepthM: 60,
    circlePullKgf: 10.2,
    circleOmega: 0.85,
    staminaPerRun: 33,
  }),
});

export function getSpeciesLimits(species) {
  return SPECIES_LIMITS[species] || SPECIES_LIMITS.bigsquid;
}

/**
 * Creates a fresh fight challenge state object.
 */
export function createFightChallenge() {
  return {
    phase: 'idle',          // 'idle' | 'surge' | 'rest' | 'telegraph' | 'circling' | 'won' | 'escaped'
    active: false,          // true once a live fight has started until won/escaped/reset
    stress: 0,              // 0..100 (% line / hook danger)
    stressRate: 0,          // %/s instantaneous change
    warningCode: null,      // null | 'stop-reeling' | 'drag-tight' | 'high-stick' | 'raise-rod' | 'slack-line' | 'low-spool' | 'telegraph' | 'reel-now' | 'hold-drag' | 'tuna-horizontal' | 'tuna-dive' | 'tuna-circling'
    outcome: null,          // null | 'won' | 'escaped'
    failReason: null,       // null | 'drag-too-strong' | 'reeled-against-push' | 'high-stick' | 'rod-too-low' | 'slack-line' | 'spooled'
    phaseTimer: 0,          // seconds elapsed in current rest / telegraph phase
    surgeElapsed: 0,        // seconds elapsed in the current surge (used for reaction grace)
    surgeCount: 0,          // number of surges launched in this fight
    pumpCount: 0,           // clean Lift -> Drop & Reel pump cycles completed
    pumpState: 'ready',     // 'ready' | 'lifted'
    fightElapsed: 0,        // total seconds fought
    peakPull: 0,            // highest kgf pull seen across the entire fight
    maxDistM: 0,            // farthest distance reached across the entire fight
    escapeElapsed: 0,       // seconds elapsed since escape triggered (for 3D escape & slow-mo)
    lastReasonHint: null,   // dominant active danger source
    // Authentic multi-phase Red Tuna fight telemetry
    tunaMode: null,         // null | 'horizontal' | 'dive' | 'circling' | 'circle-rush'
    tunaRunIndex: 0,        // violent bursts launched (1 = horizontal, 2 = vertical dive, 3 = power run)
    tunaCircleRushes: 0,    // lower-intensity desperation rushes launched while circling under the rod
    tunaRushScale: 1.0,     // pull intensity multiplier for current surge (1.0/0.92/0.80 main, 0.56->0.48->0.40 boatside)
    tunaStamina: 100,       // 0..100 % remaining burst stamina
    tunaDepthM: 2.5,        // live vertical depth in metres
    tunaCirclePhase: 0,     // radians for boatside death-circle orbit
    tunaExhausted: false,   // true once 2-3 violent runs spend burst stamina -> death-circles below boat
  };
}

/**
 * Resets an existing challenge state in-place back to idle.
 */
export function resetFightChallenge(ch, startDistM = 10) {
  ch.phase = 'idle';
  ch.active = false;
  ch.stress = 0;
  ch.stressRate = 0;
  ch.warningCode = null;
  ch.outcome = null;
  ch.failReason = null;
  ch.phaseTimer = 0;
  ch.surgeElapsed = 0;
  ch.surgeCount = 0;
  ch.pumpCount = 0;
  ch.pumpState = 'ready';
  ch.fightElapsed = 0;
  ch.peakPull = 0;
  ch.maxDistM = Math.max(0, Number(startDistM) || 0);
  ch.escapeElapsed = 0;
  ch.lastReasonHint = null;
  ch.tunaMode = null;
  ch.tunaRunIndex = 0;
  ch.tunaCircleRushes = 0;
  ch.tunaRushScale = 1.0;
  ch.tunaStamina = 100;
  ch.tunaDepthM = 2.5;
  ch.tunaCirclePhase = 0;
  ch.tunaExhausted = false;
  return ch;
}

/**
 * Starts (or immediately advances into) a surge round without resetting fish distance.
 */
export function beginFightSurge(ch, currentDistM = 10, species = null) {
  if (ch.outcome) {
    resetFightChallenge(ch, currentDistM);
  }
  ch.active = true;
  ch.phase = 'surge';
  ch.phaseTimer = 0;
  ch.surgeElapsed = 0;
  ch.surgeCount += 1;
  ch.maxDistM = Math.max(ch.maxDistM, Math.max(0, Number(currentDistM) || 0));
  if (isTunaSpecies(species)) {
    if (ch.tunaExhausted) {
      ch.tunaCircleRushes += 1;
      ch.tunaMode = 'circle-rush';
      ch.tunaRushScale = Math.max(0.38, 0.56 - (ch.tunaCircleRushes - 1) * 0.08);
    } else {
      ch.tunaRunIndex += 1;
      // Alternate violent runs: Run 1 = horizontal surface bolt, Run 2 = vertical sounding dive, Run 3 = power horizontal/diagonal run
      ch.tunaMode = ch.tunaRunIndex % 2 === 1 ? 'horizontal' : 'dive';
      ch.tunaRushScale = ch.tunaRunIndex <= 1 ? 1.0 : ch.tunaRunIndex === 2 ? 0.92 : 0.80;
    }
  } else {
    ch.tunaRushScale = 1.0;
  }
  return ch;
}

/**
 * Transitions from a completed surge into either a calm rest window OR exhausted boatside death-circles for Red Tuna.
 */
export function enterFightRest(ch, species = null) {
  if (ch.outcome) return ch;
  if (isTunaSpecies(species)) {
    const limits = getSpeciesLimits(species);
    ch.tunaStamina = Math.max(0, ch.tunaStamina - (limits.staminaPerRun || 34));
    if (ch.tunaRunIndex >= (limits.maxRuns || 3) || ch.tunaStamina <= 16) {
      ch.tunaExhausted = true;
      ch.tunaMode = 'circling';
      ch.phase = 'circling';
      ch.phaseTimer = 0;
      ch.warningCode = 'tuna-circling';
      return ch;
    }
  }
  ch.phase = 'rest';
  ch.phaseTimer = 0;
  ch.warningCode = 'reel-now';
  return ch;
}

/**
 * Advances challenge stress, phase timers, escape triggers, and victory checks by dt seconds.
 *
 * @param {object} ch - Mutable challenge state created by createFightChallenge()
 * @param {object} input
 * @param {string} input.species - 'squid' | 'bigsquid' | 'bass'
 * @param {number} input.pullKgf - Current fish pull force in kgf
 * @param {number} input.dragLimitKgf - Current effective drag threshold in kgf
 * @param {number} input.slipSpeedMs - Current spool slip payout speed in m/s
 * @param {number} input.fishDistM - Current remaining distance to fish in metres
 * @param {number} input.lineLeftM - Remaining braid on spool in metres
 * @param {boolean} input.reeling - Whether user is actively reeling / holding Hold-to-Reel
 * @param {boolean} input.running - Whether a fish surge is currently executing
 * @param {number} dt - Timestep in seconds
 * @returns {{ triggerNextSurge: boolean, justWon: boolean, justEscaped: boolean }}
 */
export function stepFightChallenge(ch, input, dt) {
  const safeDt = Math.max(0, Number.isFinite(dt) ? dt : 0);
  const result = {
    triggerNextSurge: false,
    justWon: false,
    justEscaped: false,
    justCompletedPump: false,
    justEnteredTelegraph: false,
  };

  if (ch.outcome === 'escaped') {
    ch.escapeElapsed += safeDt;
    ch.stressRate = 0;
    return result;
  }
  if (ch.outcome === 'won') {
    ch.stressRate = 0;
    return result;
  }

  const limits = getSpeciesLimits(input.species);
  const pull = Math.max(0, Number(input.pullKgf) || 0);
  const dragLim = Math.max(0.1, Number(input.dragLimitKgf) || 0.1);
  const slip = Math.max(0, Number(input.slipSpeedMs) || 0);
  const fishDist = Math.max(0, Number.isFinite(input.fishDistM) ? input.fishDistM : 10);
  const lineLeft = Number.isFinite(input.lineLeftM) ? Math.max(0, input.lineLeftM) : Infinity;
  const reeling = !!input.reeling;
  const running = !!input.running;
  const hasPitch = Number.isFinite(input.rodPitchDeg);
  const rodPitchDeg = hasPitch ? Math.max(0, Math.min(85, input.rodPitchDeg)) : 45;
  const rodPitchVelDegS = Number.isFinite(input.rodPitchVelDegS) ? input.rodPitchVelDegS : 0;
  const inSweetSpot = rodPitchDeg >= 35 && rodPitchDeg <= 65;

  if (ch.active) {
    ch.fightElapsed += safeDt;
    if (running) ch.surgeElapsed = (ch.surgeElapsed || 0) + safeDt;
    else ch.surgeElapsed = 0;
    ch.peakPull = Math.max(ch.peakPull, pull);
    ch.maxDistM = Math.max(ch.maxDistM, fishDist);

    // Track clean Lift -> Drop & Reel pump cycles during rest windows
    if (!running && hasPitch && fishDist > LANDED_DIST_M) {
      if (rodPitchDeg >= 48) {
        ch.pumpState = 'lifted';
      } else if (ch.pumpState === 'lifted' && reeling && rodPitchDeg <= 24) {
        ch.pumpCount = (ch.pumpCount || 0) + 1;
        ch.pumpState = 'ready';
        result.justCompletedPump = true;
      }
    }
  }

  // 1. Victory check: brought the catch all the way to the rod!
  if (fishDist <= LANDED_DIST_M && (reeling || (ch.active && !running))) {
    ch.phase = 'won';
    ch.outcome = 'won';
    ch.failReason = null;
    ch.stress = Math.min(ch.stress, 15);
    ch.stressRate = 0;
    ch.warningCode = null;
    result.justWon = true;
    return result;
  }

  // 2. Spooled check: ran completely out of braid while the fish is still out!
  if (Number.isFinite(lineLeft) && lineLeft <= 0.05 && fishDist > LANDED_DIST_M && (running || ch.active)) {
    ch.phase = 'escaped';
    ch.outcome = 'escaped';
    ch.failReason = 'spooled';
    ch.stress = 100;
    ch.stressRate = 0;
    ch.warningCode = 'low-spool';
    ch.escapeElapsed = 0;
    result.justEscaped = true;
    return result;
  }

  // 3. Evaluate real-world angling danger conditions
  const slipping = slip > 0.02;
  const fishPushingHard = running && (slipping || pull >= limits.pushThresholdKgf);

  let reelDangerRate = 0;
  if (reeling && fishPushingHard) {
    // Reeling against a surging / drag-stripping fish rips the hook loose or shocks the leader!
    // Brief reaction grace (220 ms) right as a surge starts scales danger gently so human reflexes feel fair.
    const graceScale = ch.surgeElapsed < SURGE_REACTION_GRACE_S ? 0.35 : 1.0;
    const pushRatio = Math.max(1.0, pull / Math.max(0.2, limits.pushThresholdKgf));
    reelDangerRate = Math.min(155, (82 + (pushRatio - 1) * 44 + slip * 22) * graceScale);
  }

  let dragDangerRate = 0;
  if (running && !slipping && dragLim > limits.safeDragMaxKgf && pull >= limits.lockedPullMinKgf) {
    // Drag locked above safe tentacle/leader tolerance while fish surges hard!
    const dragExcess = (dragLim - limits.safeDragMaxKgf) / limits.safeDragMaxKgf;
    const pullExcess = (pull - limits.lockedPullMinKgf) / Math.max(0.2, limits.lockedPullMinKgf);
    dragDangerRate = Math.min(165, 58 + dragExcess * 72 + pullExcess * 58);
  } else if (running && dragLim > limits.safeDragMaxKgf * 1.65 && pull >= limits.lockedPullMinKgf * 0.88) {
    // Extreme over-tight drag even on a moderate spike
    dragDangerRate = Math.min(145, 72 + ((dragLim / limits.safeDragMaxKgf) - 1.65) * 45);
  }

  // Holding the rod in the 35-65 deg progressive sweet spot cushions surge shocks!
  if (hasPitch && inSweetSpot && dragDangerRate > 0) {
    dragDangerRate *= 0.78;
  }

  // Low-rod shock risk (< 12 deg): blank points straight at fish and cannot cushion surge shocks
  let lowRodDangerRate = 0;
  if (hasPitch && running && rodPitchDeg < 12 && pull >= limits.pushThresholdKgf * 0.85) {
    const lowFactor = (12 - rodPitchDeg) / 12;
    const pushRatio = Math.max(0.85, pull / Math.max(0.2, limits.pushThresholdKgf));
    lowRodDangerRate = Math.min(82, 34 + lowFactor * 28 + (pushRatio - 0.85) * 18);
  }

  // High-sticking risk (> 75 deg): acute angle overloads the thin ML carbon tip section
  let highStickDangerRate = 0;
  const loadedForHighStick =
    (running && pull >= limits.pushThresholdKgf * 0.6) ||
    (!running && ch.active && fishDist > LANDED_DIST_M && pull >= 0.4 && (reeling || rodPitchVelDegS > 2));
  if (hasPitch && rodPitchDeg > 75 && loadedForHighStick) {
    const excessDeg = rodPitchDeg - 75;
    highStickDangerRate = Math.min(125, 48 + excessDeg * 5.2 + pull * 10);
  }

  // Slack-line risk: dropping the rod fast without reeling during an active fight lets the catch shake free
  let slackDangerRate = 0;
  if (hasPitch && !running && !reeling && ch.active && fishDist > 1.2 && rodPitchVelDegS < -24) {
    slackDangerRate = Math.min(62, 26 + (-rodPitchVelDegS - 24) * 0.75);
  }

  const totalDangerRate =
    reelDangerRate + dragDangerRate + lowRodDangerRate + highStickDangerRate + slackDangerRate;

  if (totalDangerRate > 0) {
    ch.stressRate = totalDangerRate;
    ch.stress = Math.min(100, ch.stress + totalDangerRate * safeDt);
    const causes = [
      ['reeled-against-push', reelDangerRate],
      ['drag-too-strong', dragDangerRate],
      ['high-stick', highStickDangerRate],
      ['rod-too-low', lowRodDangerRate],
      ['slack-line', slackDangerRate],
    ];
    causes.sort((a, b) => b[1] - a[1]);
    ch.lastReasonHint = causes[0][0];
  } else {
    // Smooth recovery when letting ATD drag work cleanly or reeling during calm rest
    const baseRecovery = slipping ? 26 : 36;
    const recoveryRate = hasPitch && inSweetSpot ? baseRecovery * 1.3 : baseRecovery;
    ch.stressRate = ch.stress > 0 ? -recoveryRate : 0;
    ch.stress = Math.max(0, ch.stress - recoveryRate * safeDt);
  }

  // 4. Escape check: stress reached 100%!
  if (ch.stress >= 100) {
    ch.phase = 'escaped';
    ch.outcome = 'escaped';
    ch.failReason = ch.lastReasonHint || (reeling ? 'reeled-against-push' : 'drag-too-strong');
    ch.stress = 100;
    ch.stressRate = 0;
    const WARN_FOR_FAIL = {
      'reeled-against-push': 'stop-reeling',
      'drag-too-strong': 'drag-tight',
      'high-stick': 'high-stick',
      'rod-too-low': 'raise-rod',
      'slack-line': 'slack-line',
    };
    ch.warningCode = WARN_FOR_FAIL[ch.failReason] || 'drag-tight';
    ch.escapeElapsed = 0;
    result.justEscaped = true;
    return result;
  }

  // 5. Phase progression for continuous active fight (rest -> telegraph -> next surge, or exhausted boatside death-circles with few lower-intensity rushes!)
  const isTuna = isTunaSpecies(input.species);
  if (ch.active && isTuna) {
    const diveTarget = limits.diveDepthM || 40;
    if (running) {
      const isCircleRush = ch.tunaMode === 'circle-rush';
      ch.tunaStamina = Math.max(0, ch.tunaStamina - safeDt * (isCircleRush ? 1.5 : 2.2));
      const targetDepth = ch.tunaMode === 'dive'
        ? diveTarget
        : isCircleRush
          ? Math.min(diveTarget * 0.78, Math.max(ch.tunaDepthM, fishDist * 0.80) + 9.0)
          : Math.min(12.0, 5.5 + ch.surgeElapsed * 1.1);
      const rate = ch.tunaMode === 'dive' ? 0.95 : isCircleRush ? 1.15 : 0.65;
      ch.tunaDepthM += (targetDepth - ch.tunaDepthM) * (1 - Math.exp(-safeDt * rate));
    } else if (ch.phase === 'circling') {
      ch.tunaMode = 'circling';
      ch.tunaStamina = Math.max(0, ch.tunaStamina - safeDt * (reeling ? 3.5 : 1.2));
      ch.tunaCirclePhase += safeDt * (limits.circleOmega || 1.05);
      // As angler pumps & reels fish closer, the circling bluefin spirals upward toward boatside!
      const spiralDepth = Math.min(diveTarget * 0.85, Math.max(1.2, fishDist * 0.72));
      ch.tunaDepthM += (spiralDepth - ch.tunaDepthM) * (1 - Math.exp(-safeDt * 1.4));
    } else if (ch.phase === 'telegraph' && ch.tunaExhausted) {
      // Brief slow coil under the rod right before a shorter boatside desperation rush
      ch.tunaMode = 'circling';
      ch.tunaCirclePhase += safeDt * (limits.circleOmega || 1.05) * 0.55;
    } else {
      // Rest / telegraph: gradual upward lift while pumping/reeling
      const liftDepth = Math.max(2.5, Math.min(ch.tunaDepthM, fishDist * 0.85));
      ch.tunaDepthM += (liftDepth - ch.tunaDepthM) * (1 - Math.exp(-safeDt * (reeling ? 0.9 : 0.25)));
    }
  }

  if (ch.active && !running) {
    if (ch.phase === 'rest') {
      ch.phaseTimer += safeDt;
      if (ch.phaseTimer >= limits.restDurationS) {
        if (isTuna && (ch.tunaRunIndex >= (limits.maxRuns || 3) || ch.tunaStamina <= 16)) {
          ch.tunaExhausted = true;
          ch.tunaMode = 'circling';
          ch.phase = 'circling';
          ch.phaseTimer = 0;
        } else {
          ch.phase = 'telegraph';
          ch.phaseTimer = 0;
          result.justEnteredTelegraph = true;
        }
      }
    } else if (ch.phase === 'circling' && isTuna) {
      // Even while exhausted & circling under the rod, the tuna still makes 2-3 shorter, lower-intensity desperation rushes!
      const maxCircleRushes = limits.maxCircleRushes ?? 2;
      const circleRushIntervalS = limits.circleRushIntervalS ?? 4.8;
      if (ch.tunaCircleRushes < maxCircleRushes && fishDist > LANDED_DIST_M + 0.8) {
        ch.phaseTimer += safeDt;
        if (ch.phaseTimer >= circleRushIntervalS) {
          ch.phase = 'telegraph';
          ch.phaseTimer = 0;
          result.justEnteredTelegraph = true;
        }
      }
    } else if (ch.phase === 'telegraph') {
      ch.phaseTimer += safeDt;
      if (ch.phaseTimer >= limits.telegraphDurationS) {
        ch.phase = 'surge';
        ch.phaseTimer = 0;
        ch.surgeElapsed = 0;
        ch.surgeCount += 1;
        if (isTuna) {
          if (ch.tunaExhausted) {
            ch.tunaCircleRushes += 1;
            ch.tunaMode = 'circle-rush';
            ch.tunaRushScale = Math.max(0.38, 0.56 - (ch.tunaCircleRushes - 1) * 0.08);
          } else {
            ch.tunaRunIndex += 1;
            ch.tunaMode = ch.tunaRunIndex % 2 === 1 ? 'horizontal' : 'dive';
            ch.tunaRushScale = ch.tunaRunIndex <= 1 ? 1.0 : ch.tunaRunIndex === 2 ? 0.92 : 0.80;
          }
        }
        result.triggerNextSurge = true;
      }
    }
  }

  // 6. Live tactical warning / prompt code for the HUD
  if (reelDangerRate > 0) {
    ch.warningCode = 'stop-reeling';
  } else if (highStickDangerRate > 0) {
    ch.warningCode = 'high-stick';
  } else if (dragDangerRate > 0) {
    ch.warningCode = 'drag-tight';
  } else if (lowRodDangerRate > 0) {
    ch.warningCode = 'raise-rod';
  } else if (slackDangerRate > 0) {
    ch.warningCode = 'slack-line';
  } else if (Number.isFinite(lineLeft) && lineLeft < 12) {
    ch.warningCode = 'low-spool';
  } else if (ch.phase === 'telegraph') {
    ch.warningCode = 'telegraph';
  } else if (ch.phase === 'circling') {
    ch.warningCode = 'tuna-circling';
  } else if (ch.phase === 'rest') {
    ch.warningCode = 'reel-now';
  } else if (running) {
    if (isTuna && ch.tunaMode === 'circle-rush') ch.warningCode = 'tuna-circle-rush';
    else if (isTuna && ch.tunaMode === 'dive') ch.warningCode = 'tuna-dive';
    else if (isTuna && ch.tunaMode === 'horizontal') ch.warningCode = 'tuna-horizontal';
    else ch.warningCode = 'hold-drag';
  } else {
    ch.warningCode = null;
  }

  return result;
}
