// Keyboard input for two fighters on one keyboard, plus the menu keys.
// Player 1: A/D move, W jump, S block, F jab, G kick, H uppercut.
// Player 2: Arrow Left/Right move, Arrow Up jump, Arrow Down block, K jab, L kick,
// Period uppercut. Enter/Space confirms on menus; P pauses; R restarts after a match.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const PLAYER_KEYS = [
  {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    jab: 'KeyF',
    kick: 'KeyG',
    uppercut: 'KeyH',
  },
  {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    jab: 'KeyK',
    kick: 'KeyL',
    uppercut: 'Period',
  },
];

/**
 * Read the keys held down right now for one fighter: -1/0/1 movement, whether the
 * fighter is jumping or blocking, and which attack buttons were just pressed.
 * A press is reported once, on the frame its key goes down.
 */
export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  let actions = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    down.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP') actions |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    down.delete(event.code);
  }

  function onBlur() {
    down.clear();
    pressed.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The held state of one fighter's keys, read fresh each frame. */
    fighter(index) {
      const keys = PLAYER_KEYS[index];
      const left = down.has(keys.left) ? -1 : 0;
      const right = down.has(keys.right) ? 1 : 0;
      return {
        move: left + right,
        jump: pressed.has(keys.jump),
        block: down.has(keys.block),
        jab: pressed.has(keys.jab),
        kick: pressed.has(keys.kick),
        uppercut: pressed.has(keys.uppercut),
      };
    },
    /** Menu actions pressed since the last read; reading clears them. */
    takeActions() {
      const value = actions;
      actions = 0;
      return value;
    },
    /** Forget this frame's just-pressed keys; call once per simulation step. */
    endStep() {
      pressed.clear();
    },
  };
}
