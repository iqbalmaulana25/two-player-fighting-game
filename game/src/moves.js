// The move list: one definition per attack, with its reach, damage and timing.
// A move is a short state machine — startup, active, recovery — so a jab is fast and
// short, a roundhouse reaches far but leaves its fighter open, and the Ember
// Uppercut spends meter to launch the victim into the air.

import { MOVES } from './config.js';

export const MOVE_KEYS = ['jab', 'kick', 'uppercut'];

/** The definition of a move by its key, or null for an unknown key. */
export function moveDef(key) {
  return MOVES[key] ?? null;
}

/** Whether the fighter may spend meter on this move right now. */
export function moveAffordable(key, meter) {
  const def = moveDef(key);
  if (def === null) return false;
  return meter >= (def.cost ?? 0);
}

/**
 * The attack state a fighter enters when it throws `key`: which phase it is in and
 * how many frames are left in it. Frames are counted in simulation steps (60/s).
 */
export function startMove(key) {
  const def = moveDef(key);
  return { key, def, phase: 'startup', framesLeft: def.startup, hasHit: false };
}

/** Advance an attack state one step; returns the phase it ends in. */
export function stepMove(attack) {
  attack.framesLeft -= 1;
  if (attack.framesLeft > 0) return attack.phase;
  if (attack.phase === 'startup') {
    attack.phase = 'active';
    attack.framesLeft = attack.def.active;
  } else if (attack.phase === 'active') {
    attack.phase = 'recovery';
    attack.framesLeft = attack.def.recovery;
  } else {
    attack.phase = 'done';
  }
  return attack.phase;
}
