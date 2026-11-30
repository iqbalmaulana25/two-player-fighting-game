// One fighter: position, facing, health, meter and the state machine that drives
// it — idle, walk, jump, attack, block, hitstun, launched, down and KO. A fighter
// only ever moves by these rules, so the same code plays a human, the autopilot in
// a screenshot scene, and the title screen's sparring demo.

import { FIELD, FIGHTER, STEP } from './config.js';
import { moveAffordable, startMove, stepMove } from './moves.js';

/** Where each fighter stands when a round opens. */
export function spawnPositions() {
  return [
    { x: FIELD.width * 0.32, facing: 1 },
    { x: FIELD.width * 0.68, facing: -1 },
  ];
}

/** A fresh fighter: full health and meter, standing, facing its rival. */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    health: FIGHTER.maxHealth,
    meter: 0,
    state: 'idle',
    stateTime: 0,
    attack: null,
    blocking: false,
    onGround: true,
    roundsWon: 0,
    /** Frames the fighter cannot act (hitstun or blockstun). */
    stun: 0,
    /** How far the fighter is knocked back while launched. */
    launched: false,
  };
}

/** Put a fighter back on its feet for a new round, keeping its rounds won. */
export function resetFighter(fighter, x, facing) {
  const kept = fighter.roundsWon;
  const fresh = createFighter(fighter.def, x, facing);
  fresh.roundsWon = kept;
  Object.assign(fighter, fresh);
}

/** The front edge of the fighter, the side its attacks reach from. */
export function frontEdge(fighter) {
  return fighter.facing > 0
    ? fighter.x + FIGHTER.width / 2
    : fighter.x - FIGHTER.width / 2;
}

/** The fighter's body box, for hit tests. */
export function bodyBox(fighter) {
  return {
    left: fighter.x - FIGHTER.width / 2,
    right: fighter.x + FIGHTER.width / 2,
    top: fighter.y - FIGHTER.height,
    bottom: fighter.y,
  };
}

/** The attack's reach box while its active frames run, or null when it cannot hit. */
export function attackBox(fighter) {
  if (fighter.attack === null || fighter.attack.phase !== 'active') return null;
  const def = fighter.attack.def;
  const front = frontEdge(fighter);
  return {
    left: fighter.facing > 0 ? front : front - def.range,
    right: fighter.facing > 0 ? front + def.range : front,
    top: fighter.y - def.height,
    bottom: fighter.y,
  };
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/**
 * One simulation step for a fighter. `input` is the held keys ({move, jump, block,
 * jab, kick, uppercut}); `rival` is the other fighter, used for facing and hits.
 * Returns an event object describing what happened this step: which move was
 * thrown, whether a hit landed and was blocked, and whether the fighter fell.
 */
export function stepFighter(fighter, input, rival, events) {
  const result = { threw: null, hit: null, blocked: false, fell: false };
  fighter.stateTime += STEP;

  // A fighter in hitstun or launched cannot act; it only slides and falls.
  if (fighter.stun > 0) {
    fighter.stun -= 1;
    if (fighter.state === 'hit' && fighter.stun === 0 && fighter.onGround) {
      fighter.state = 'idle';
    }
  }

  // Facing always tracks the rival while the fighter is free to move.
  if (fighter.state !== 'attack' && fighter.state !== 'hit' && fighter.state !== 'ko') {
    fighter.facing = rival.x >= fighter.x ? 1 : -1;
  }

  const free = fighter.stun === 0 && fighter.state !== 'ko' && fighter.state !== 'down';

  if (free && fighter.attack !== null) {
    const phase = stepMove(fighter.attack);
    if (phase === 'done') {
      fighter.attack = null;
      fighter.state = 'idle';
    }
  }

  if (free && fighter.attack === null) {
    // Block: hold back toward the rival, or the block key, while standing.
    fighter.blocking = fighter.onGround && (input.block || (input.move !== 0 && input.move !== fighter.facing));
    if (fighter.blocking) {
      fighter.state = 'block';
      fighter.vx = 0;
    } else if (input.jump && fighter.onGround) {
      fighter.vy = -FIGHTER.jumpSpeed;
      fighter.onGround = false;
      fighter.state = 'jump';
    } else if (input.uppercut && moveAffordable('uppercut', fighter.meter)) {
      fighter.meter -= 50;
      fighter.attack = startMove('uppercut');
      fighter.state = 'attack';
      result.threw = 'uppercut';
    } else if (input.kick) {
      fighter.attack = startMove('kick');
      fighter.state = 'attack';
      result.threw = 'kick';
    } else if (input.jab) {
      fighter.attack = startMove('jab');
      fighter.state = 'attack';
      result.threw = 'jab';
    } else if (input.move !== 0 && fighter.onGround) {
      fighter.state = 'walk';
      fighter.vx = input.move * FIGHTER.walkSpeed;
    } else if (fighter.onGround) {
      fighter.state = 'idle';
      fighter.vx = 0;
    }
  }

  // A hit lands when the attack's reach box crosses the rival's body and this
  // attack has not hit yet this swing.
  if (fighter.attack !== null && !fighter.attack.hasHit) {
    const box = attackBox(fighter);
    if (box !== null && boxesOverlap(box, bodyBox(rival))) {
      fighter.attack.hasHit = true;
      result.hit = fighter.attack.key;
      result.blocked = rival.blocking && rival.onGround && rival.facing === -fighter.facing;
    }
  }

  // Friction: a pushed fighter slides and stops. Only walking sets speed on the
  // ground; in the air the fighter drifts a little toward its held direction.
  if (fighter.state !== 'walk' && fighter.attack === null) {
    if (!fighter.onGround && input.move !== 0) {
      fighter.vx = input.move * FIGHTER.walkSpeed * 0.8;
    } else {
      fighter.vx *= 0.82;
      if (Math.abs(fighter.vx) < 4) fighter.vx = 0;
    }
  }

  // Physics: gravity, the floor, and the arena walls.
  fighter.vy += FIGHTER.gravity * STEP;
  fighter.x += fighter.vx * STEP;
  fighter.y += fighter.vy * STEP;
  if (fighter.y >= FIELD.groundY) {
    if (!fighter.onGround && fighter.state === 'jump') fighter.state = 'idle';
    if (fighter.launched) {
      fighter.launched = false;
      fighter.state = 'down';
      fighter.stateTime = 0;
      result.fell = true;
    }
    fighter.y = FIELD.groundY;
    fighter.vy = 0;
    fighter.onGround = true;
  } else {
    fighter.onGround = false;
  }
  const half = FIGHTER.width / 2;
  fighter.x = Math.max(half + 8, Math.min(FIELD.width - half - 8, fighter.x));

  // Fighters cannot pass through each other: push them apart.
  const gap = FIGHTER.width * 0.9;
  const apart = rival.x - fighter.x;
  if (Math.abs(apart) < gap && fighter.onGround && rival.onGround) {
    const push = (gap - Math.abs(apart)) / 2;
    const dir = apart >= 0 ? 1 : -1;
    fighter.x -= dir * push;
    rival.x += dir * push;
  }

  // A downed fighter gets up after a beat.
  if (fighter.state === 'down' && fighter.stateTime > 0.7 && fighter.stun === 0) {
    fighter.state = 'idle';
  }
  return result;
}

/**
 * Apply a landed blow to `victim`: damage, stun, knockback and meter for both
 * fighters. Returns true when the blow knocked the victim out.
 */
export function applyHit(attacker, victim, moveKey, blocked) {
  const def = attacker.attack.def;
  if (blocked) {
    victim.health = Math.max(1, victim.health - 1);
    victim.stun = def.blockstun;
    victim.state = 'block';
    victim.vx = attacker.facing * FIGHTER.blockPush;
    victim.meter = Math.min(FIGHTER.maxMeter, victim.meter + FIGHTER.meterOnBlock);
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + def.meter / 2);
    return false;
  }
  victim.health = Math.max(0, victim.health - def.damage);
  victim.stun = def.hitstun;
  victim.attack = null;
  victim.blocking = false;
  victim.vx = attacker.facing * def.push;
  if (def.launch) {
    victim.vy = -def.launch;
    victim.onGround = false;
    victim.launched = true;
    victim.state = 'hit';
  } else {
    victim.state = 'hit';
  }
  victim.meter = Math.min(FIGHTER.maxMeter, victim.meter + FIGHTER.meterOnHurt);
  attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + def.meter);
  if (victim.health === 0) {
    victim.state = 'ko';
    victim.stun = 0;
    victim.attack = null;
  }
  return victim.health === 0;
}
