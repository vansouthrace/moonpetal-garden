// Keyboard and pointer input. Held keys steer the gardener; one-shot presses
// (interact, buy, pause, seed choice) are queued as flags and taken once by
// the loop, so a press between two frames is never lost and never counted
// twice. Clicking a plot walks the gardener toward it.
export const ACTION_INTERACT = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BUY = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const INTERACT = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const BUY = new Set(['KeyB']);
const SEEDS = new Map([['Digit1', 'sunpetal'], ['Digit2', 'starcarrot'], ['Digit3', 'moonberry']]);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let select = null;
  let pointer = null;

  function onKey(code, isDown) {
    if (LEFT.has(code)) left = isDown;
    else if (RIGHT.has(code)) right = isDown;
    else if (UP.has(code)) up = isDown;
    else if (DOWN.has(code)) down = isDown;
    if (isDown) {
      if (INTERACT.has(code)) actions |= ACTION_INTERACT;
      else if (PAUSE.has(code)) actions |= ACTION_PAUSE;
      else if (BUY.has(code)) actions |= ACTION_BUY;
      else if (SEEDS.has(code)) select = SEEDS.get(code);
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if ([...LEFT, ...RIGHT, ...UP, ...DOWN, ...INTERACT, ...PAUSE, ...BUY, ...SEEDS.keys()].some((set) => set.has(event.code))) {
      event.preventDefault();
    }
    onKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => onKey(event.code, false));
  window.addEventListener('blur', () => {
    left = right = up = down = false;
    pointer = null;
  });

  target.addEventListener('pointerdown', (event) => {
    pointer = { x: event.clientX, y: event.clientY };
  });
  target.addEventListener('pointermove', (event) => {
    if (pointer) pointer = { x: event.clientX, y: event.clientY };
  });
  target.addEventListener('pointerup', () => {
    pointer = null;
  });

  return {
    // Steering: pointer drag wins when active, else the held keys.
    move(canvas) {
      if (pointer) {
        const rect = canvas.getBoundingClientRect();
        const px = ((pointer.x - rect.left) / rect.width) * 1280;
        const py = ((pointer.y - rect.top) / rect.height) * 720;
        return { pointer: { x: px, y: py } };
      }
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    takeActions() {
      const taken = actions;
      const takenSelect = select;
      actions = 0;
      select = null;
      return { actions: taken, select: takenSelect };
    },
  };
}
