// Ember Clash — every tuning number and colour in one place. The arena is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A round lasts this long; the fighter with more health when it hits zero wins it. */
export const ROUND_SECONDS = 60;

/** Rounds a fighter must win to take the match. */
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 88,
  height: 184,
  walkSpeed: 300,
  jumpSpeed: 780,
  gravity: 2300,
  maxHealth: 100,
  maxMeter: 100,
  /** Meter gained for landing a hit, taking a hit, and blocking one. */
  meterOnHit: 14,
  meterOnHurt: 8,
  meterOnBlock: 5,
  /** How far a blocked hit pushes the defender back. */
  blockPush: 90,
  /** How far a clean hit pushes the defender back. */
  hitPush: 150,
};

export const MOVES = {
  jab: {
    name: 'Ember Jab',
    startup: 4,
    active: 3,
    recovery: 9,
    range: 104,
    height: 120,
    damage: 5,
    hitstun: 13,
    blockstun: 7,
    push: 60,
    meter: 10,
  },
  kick: {
    name: 'Roundhouse Kick',
    startup: 10,
    active: 4,
    recovery: 16,
    range: 152,
    height: 130,
    damage: 9,
    hitstun: 18,
    blockstun: 10,
    push: 170,
    meter: 14,
  },
  uppercut: {
    name: 'Ember Uppercut',
    startup: 12,
    active: 5,
    recovery: 22,
    range: 108,
    height: 190,
    damage: 16,
    hitstun: 26,
    blockstun: 12,
    push: 260,
    meter: 0,
    /** Meter the attacker spends to throw it. */
    cost: 50,
    /** It launches the victim into the air. */
    launch: 620,
  },
};

/** Hitstop: frames the whole fight freezes when a blow lands. */
export const HITSTOP = { jab: 4, kick: 6, uppercut: 9 };

/** Screen shake, in pixels, on a clean hit and on a KO. */
export const SHAKE = { hit: 5, ko: 12 };

export const FIGHTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Fist',
    body: '#e5484d',
    dark: '#8f1d22',
    trim: '#ffb347',
    skin: '#f2c9a0',
    hair: '#2b1a12',
    accent: '#ff6b35',
  },
  {
    id: 'bram',
    name: 'BRAM',
    title: 'Storm Guard',
    body: '#2f6fed',
    dark: '#163a7d',
    trim: '#7dd3fc',
    skin: '#c98d5f',
    hair: '#101820',
    accent: '#38bdf8',
  },
];

export const PALETTE = {
  skyTop: '#2a1030',
  skyMid: '#7a2d3f',
  skyLow: '#e2703a',
  sun: '#ffd166',
  volcano: '#3a1a2e',
  volcanoGlow: '#ff5a2a',
  farRoof: '#241428',
  roof: '#33202e',
  roofEdge: '#4a2c3a',
  floorLine: '#5c3a4a',
  panel: '#1c1218',
  panelEdge: '#6b3a4a',
  text: '#fff3e0',
  muted: '#d8a08c',
  gold: '#ffd166',
  healthFull: '#7ee081',
  healthLow: '#ff5a4e',
  meter: '#ffd166',
  meterFull: '#ffe9a8',
  timer: '#fff3e0',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'ember-clash.record';
