// Keyboard and pointer input. Held keys give a movement vector; one-shot presses (confirm,
// pause, craft, eat, attack) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CRAFT = 4;
export const ACTION_EAT_BERRY = 8;
export const ACTION_EAT_MEAL = 16;
export const ACTION_ATTACK = 32;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const CRAFT = new Set(['KeyC']);
const EAT_BERRY = new Set(['Digit1']);
const EAT_MEAL = new Set(['Digit2']);
const MODE_ASHEN = new Set(['Digit3']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let gather = false;
  let actions = 0;
  let mouse = { x: 0, y: 0, clicked: false };

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (event.code === 'KeyE') gather = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CRAFT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CRAFT;
    } else if (EAT_BERRY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_EAT_BERRY;
    } else if (EAT_MEAL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_EAT_MEAL;
    } else if (MODE_ASHEN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_ATTACK;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (event.code === 'KeyE') gather = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
    gather = false;
  });
  target.addEventListener('pointerdown', (event) => {
    mouse = { x: event.clientX, y: event.clientY, clicked: true };
    actions |= ACTION_CONFIRM;
  });

  return {
    /** Normalised movement vector from held keys. */
    move() {
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    gathering() {
      return gather;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const clicked = mouse.clicked;
      const at = { x: mouse.x, y: mouse.y };
      mouse.clicked = false;
      return clicked ? at : null;
    },
  };
}
