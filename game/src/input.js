// Gobble Dash — keyboard and mouse input.
// One clear job: turn raw keys and pointer events into one plain input
// object per frame, with edge-triggered actions (jump, dash, confirm)
// that fire exactly once per press.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'hide',
  KeyS: 'hide',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyJ: 'dash',
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, clicked: false, down: false };

  function codeOf(event) {
    return KEYMAP[event.code] || null;
  }

  window.addEventListener('keydown', (event) => {
    const action = codeOf(event);
    if (!action) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = codeOf(event);
    if (action) held.delete(action);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });

  function pointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 960,
      y: ((event.clientY - rect.top) / rect.height) * 540,
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    const pos = pointerPos(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const pos = pointerPos(event);
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.down = true;
    pointer.clicked = true;
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  return {
    pointer,
    // Read this frame's input. Edge actions are consumed here, so a held
    // key never repeats a jump or a dash.
    read() {
      const input = {
        left: held.has('left'),
        right: held.has('right'),
        hide: held.has('hide'),
        jump: pressed.has('jump'),
        dash: pressed.has('dash'),
        confirm: pressed.has(ACTION_CONFIRM),
        pause: pressed.has(ACTION_PAUSE),
        restart: pressed.has(ACTION_RESTART),
        mute: pressed.has(ACTION_MUTE),
        clicked: pointer.clicked,
        clickX: pointer.x,
        clickY: pointer.y,
        pointerDown: pointer.down,
      };
      pressed.clear();
      pointer.clicked = false;
      return input;
    },
  };
}
