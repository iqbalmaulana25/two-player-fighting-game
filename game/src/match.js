// The match: two fighters, a round timer, best-of-three rounds and the moments
// between them — round intro, FIGHT!, KO, and the match winner. The match owns the
// clock and the score; the fighters own themselves.

import { FIELD, FIGHTERS, HITSTOP, ROUND_SECONDS, ROUNDS_TO_WIN, STEP } from './config.js';
import { applyHit, bodyBox, createFighter, resetFighter, spawnPositions, stepFighter } from './fighter.js';
import { createEffects } from './effects.js';

export const EVENT_KO = 1;
export const EVENT_ROUND_END = 2;
export const EVENT_MATCH_END = 4;

/** A fresh match: both fighters at full health, round 1 about to be announced. */
export function createMatch(random) {
  const spawns = spawnPositions();
  const fighters = [
    createFighter(FIGHTERS[0], spawns[0].x, spawns[0].facing),
    createFighter(FIGHTERS[1], spawns[1].x, spawns[1].facing),
  ];
  return {
    fighters,
    round: 1,
    timer: ROUND_SECONDS,
    phase: 'intro',
    phaseTime: 0,
    winner: -1,
    loser: -1,
    roundWinner: -1,
    effects: createEffects(random),
    hitstop: 0,
    shake: 0,
    lastEvents: [],
  };
}

/** Start a new round: fighters back on their marks, timer full, intro playing. */
export function startRound(match) {
  const spawns = spawnPositions();
  resetFighter(match.fighters[0], spawns[0].x, spawns[0].facing);
  resetFighter(match.fighters[1], spawns[1].x, spawns[1].facing);
  match.timer = ROUND_SECONDS;
  match.phase = 'intro';
  match.phaseTime = 0;
  match.roundWinner = -1;
  match.hitstop = 0;
  match.shake = 0;
}

/** The banner text for the current phase: ROUND 1, FIGHT!, K.O.! or the winner. */
export function bannerText(match) {
  if (match.phase === 'intro') return match.phaseTime < 0.9 ? `ROUND ${match.round}` : 'FIGHT!';
  if (match.phase === 'ko') return 'K.O.!';
  if (match.phase === 'over') {
    return match.winner >= 0 ? `${match.fighters[match.winner].def.name} WINS` : 'DRAW';
  }
  return '';
}

function endRound(match, winnerIndex) {
  match.roundWinner = winnerIndex;
  match.phase = 'ko';
  match.phaseTime = 0;
  match.shake = 12;
  match.lastEvents.push(EVENT_KO);
  if (winnerIndex >= 0) {
    match.fighters[winnerIndex].roundsWon += 1;
    if (match.fighters[winnerIndex].roundsWon >= ROUNDS_TO_WIN) {
      match.winner = winnerIndex;
      match.loser = 1 - winnerIndex;
    }
  }
}

function endMatchByTime(match) {
  const [a, b] = match.fighters;
  if (a.health === b.health) {
    match.roundWinner = -1;
  } else {
    match.roundWinner = a.health > b.health ? 0 : 1;
    match.fighters[match.roundWinner].roundsWon += 1;
  }
  match.phase = 'ko';
  match.phaseTime = 0;
  match.lastEvents.push(EVENT_ROUND_END);
  const winner = match.roundWinner;
  if (winner >= 0 && match.fighters[winner].roundsWon >= ROUNDS_TO_WIN) {
    match.winner = winner;
    match.loser = 1 - winner;
  }
}

/**
 * One simulation step. `inputs` holds one held-keys object per fighter. During
 * hitstop the world freezes and only the effects tick. Returns the events of
 * this step: KO, round end or match end.
 */
export function stepMatch(match, inputs) {
  match.lastEvents = [];
  match.effects.step();

  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return match.lastEvents;
  }
  if (match.shake > 0) match.shake = Math.max(0, match.shake - 0.6);

  match.phaseTime += STEP;

  if (match.phase === 'intro') {
    if (match.phaseTime >= 1.6) {
      match.phase = 'fight';
      match.phaseTime = 0;
    }
    return match.lastEvents;
  }

  if (match.phase === 'ko') {
    // Let the loser fall and the sparks fade, then move on.
    stepFighter(match.fighters[0], { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false }, match.fighters[1], match.lastEvents);
    stepFighter(match.fighters[1], { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false }, match.fighters[0], match.lastEvents);
    if (match.phaseTime >= 2.2) {
      if (match.winner >= 0) {
        match.phase = 'over';
        match.phaseTime = 0;
        match.lastEvents.push(EVENT_MATCH_END);
      } else {
        match.round += 1;
        startRound(match);
      }
    }
    return match.lastEvents;
  }

  if (match.phase === 'over') return match.lastEvents;

  // Fight: the timer runs and both fighters act.
  match.timer -= STEP;
  const [a, b] = match.fighters;
  const ra = stepFighter(a, inputs[0], b, match.lastEvents);
  const rb = stepFighter(b, inputs[1], a, match.lastEvents);

  for (const [attacker, victim, result] of [[a, b, ra], [b, a, rb]]) {
    if (result.hit === null) continue;
    // The other fighter's blow may have interrupted this one first: a fighter
    // whose attack was cleared loses the trade and its hit does not land.
    if (attacker.attack === null) continue;
    const blocked = result.blocked;
    const ko = applyHit(attacker, victim, result.hit, blocked);
    const def = attacker.attack.def;
    match.hitstop = blocked ? 2 : HITSTOP[result.hit] ?? 4;
    match.shake = blocked ? 2 : 5;
    const box = bodyBox(victim);
    const hx = attacker.facing > 0 ? box.left : box.right;
    match.effects.burst(hx, box.top + 40, attacker.def.accent, blocked ? 6 : 14, result.hit === 'uppercut');
    if (ko) endRound(match, attacker === a ? 0 : 1);
  }

  if (match.phase === 'fight' && match.timer <= 0) {
    match.timer = 0;
    endMatchByTime(match);
  }
  return match.lastEvents;
}
