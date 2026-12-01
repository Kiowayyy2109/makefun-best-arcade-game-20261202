// VOIDFORGE ARENA — keyboard and pointer input. Held keys give a movement vector; the
// pointer gives an aim point in arena coordinates and, held down, cannon fire. One-shot
// presses (launch/restart, pause) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter', 'NumpadEnter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'Space']);
const FIRE_KEYS = new Set(['KeyF', 'KeyJ']);

export function createInput(target) {
  const held = new Set();
  let actions = 0;
  let firing = false;
  let aimX = FIELD.width / 2;
  let aimY = 120;

  /** Pointer position in arena coordinates, through the same fit-the-window transform the renderer uses. */
  function toWorld(clientX, clientY) {
    const ratio = window.devicePixelRatio || 1;
    const scale = Math.min((window.innerWidth * ratio) / FIELD.width, (window.innerHeight * ratio) / FIELD.height);
    const ox = (window.innerWidth * ratio - FIELD.width * scale) / 2;
    const oy = (window.innerHeight * ratio - FIELD.height * scale) / 2;
    aimX = (clientX * ratio - ox) / scale;
    aimY = (clientY * ratio - oy) / scale;
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (
      LEFT.has(event.code) || RIGHT.has(event.code) || UP.has(event.code) || DOWN.has(event.code)
      || DASH.has(event.code) || FIRE_KEYS.has(event.code)
    ) {
      held.add(event.code);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    held.clear();
    firing = false;
  });
  target.addEventListener('pointermove', (event) => {
    toWorld(event.clientX, event.clientY);
  });
  target.addEventListener('pointerdown', (event) => {
    toWorld(event.clientX, event.clientY);
    firing = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => {
    firing = false;
  });

  function anyOf(set) {
    for (const code of set) if (held.has(code)) return true;
    return false;
  }

  return {
    /** The movement vector, each axis -1, 0 or 1 (the world normalises diagonals). */
    move() {
      return {
        mx: (anyOf(RIGHT) ? 1 : 0) - (anyOf(LEFT) ? 1 : 0),
        my: (anyOf(DOWN) ? 1 : 0) - (anyOf(UP) ? 1 : 0),
      };
    },
    /** The aim point in arena coordinates. */
    aim() {
      return { x: aimX, y: aimY };
    },
    /** Cannon fire: the pointer held down, or a fire key held. */
    firing() {
      return firing || anyOf(FIRE_KEYS);
    },
    /** Dash thrusters requested this frame. */
    dashing() {
      return anyOf(DASH);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
