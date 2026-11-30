// The screenshot scenes behind ?shot=title|clash|special|ko. Each one plays the
// real match forward from a fresh start for a fixed number of steps, steered by a
// simple autopilot (walk toward the rival, attack when in reach, block sometimes,
// jump back when cornered), so the frame is what a short match really looks like
// and the same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { createMatch, startRound, stepMatch } from './match.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** One fighter's held keys, built by the autopilot from the live match. */
function autopilot(match, index, random) {
  const me = match.fighters[index];
  const rival = match.fighters[1 - index];
  const distance = Math.abs(rival.x - me.x);
  const toward = rival.x > me.x ? 1 : -1;
  const input = { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false };
  if (me.state === 'hit' || me.state === 'ko' || me.state === 'down') return input;
  if (distance > 150) {
    input.move = toward;
  } else if (distance > 105) {
    input.move = toward;
    if (random.next() < 0.3) input.kick = true;
  } else if (random.next() < 0.55) {
    input.jab = true;
  } else if (random.next() < 0.25) {
    input.kick = true;
  }
  if (me.meter >= 50 && distance < 110 && random.next() < 0.5) input.uppercut = true;
  if (rival.attack !== null && distance < 160 && random.next() < 0.3) input.block = true;
  return input;
}

/**
 * Set `match` to the named scene (title, clash, special or ko; any other name is
 * title) and return the screen to draw over it and the banner to show.
 */
export function stageShot(name, match, random) {
  if (name !== 'clash' && name !== 'special' && name !== 'ko') {
    // Title: both fighters idle on the stage, no round running — stood wide apart
    // so the title and controls text never covers them.
    match.fighters[0].x = FIELD.width * 0.16;
    match.fighters[0].facing = 1;
    match.fighters[1].x = FIELD.width * 0.84;
    match.fighters[1].facing = -1;
    return { screen: SCREEN_TITLE, banner: null };
  }

  // Clash: spar until both fighters are close and trading blows, health dented,
  // one of them mid-swing so the attack reads in the still frame.
  let steps = 0;
  while (steps < 60 * 14) {
    const inputs = [autopilot(match, 0, random), autopilot(match, 1, random)];
    stepMatch(match, inputs);
    steps += 1;
    if (match.phase !== 'fight') continue;
    const [a, b] = match.fighters;
    const close = Math.abs(a.x - b.x) < 170;
    const trading = (a.attack !== null && a.attack.phase === 'active') || (b.attack !== null && b.attack.phase === 'active');
    const dented = a.health < 92 && b.health < 92;
    if (close && trading && dented && steps > 60 * 3) break;
  }
  if (name === 'clash') {
    return { screen: SCREEN_PLAY, banner: null };
  }

  if (name === 'special') {
    // Special: give Kira a full meter and a clear shot, then freeze the frame on
    // the uppercut's active hit — sparks flying, Bram launched. Wait for the
    // fight to be running and for Kira to be free before throwing, and keep
    // pressing until the move actually starts.
    const kira = match.fighters[0];
    const bram = match.fighters[1];
    let guard = 0;
    while (match.phase !== 'fight' && guard < 300) {
      stepMatch(match, [
        { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false },
        { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false },
      ]);
      guard += 1;
    }
    kira.meter = 100;
    kira.x = bram.x - 110;
    kira.y = FIELD.groundY;
    kira.vx = 0;
    kira.vy = 0;
    kira.onGround = true;
    kira.facing = 1;
    kira.attack = null;
    kira.stun = 0;
    kira.state = 'idle';
    bram.facing = -1;
    bram.attack = null;
    bram.stun = 0;
    bram.state = 'idle';
    guard = 0;
    while (guard < 240) {
      const free = kira.attack === null && kira.stun === 0 && kira.state !== 'hit' && kira.state !== 'ko' && kira.state !== 'down';
      const input = { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: free };
      stepMatch(match, [input, { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false }]);
      guard += 1;
      if (kira.attack !== null && kira.attack.key === 'uppercut' && kira.attack.phase === 'active') break;
    }
    return { screen: SCREEN_PLAY, banner: null };
  }

  // KO: wear Bram down to a sliver, then let Kira finish the round. Start from
  // a fresh round when the earlier spar already ended one.
  if (match.phase === 'ko' || match.phase === 'over') {
    match.round = 1;
    startRound(match);
    let warmup = 0;
    while (match.phase !== 'fight' && warmup < 300) {
      stepMatch(match, [
        { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false },
        { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false },
      ]);
      warmup += 1;
    }
  }
  const bram = match.fighters[1];
  bram.health = 6;
  let guard = 0;
  while (match.phase !== 'ko' && guard < 60 * 20) {
    const inputs = [autopilot(match, 0, random), autopilot(match, 1, random)];
    stepMatch(match, inputs);
    guard += 1;
  }
  // Let the KO banner and the fallen fighter settle for a beat.
  for (let i = 0; i < 45; i += 1) {
    stepMatch(match, [
      { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false },
      { move: 0, jump: false, block: false, jab: false, kick: false, uppercut: false },
    ]);
  }
  return { screen: match.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY, banner: null };
}
