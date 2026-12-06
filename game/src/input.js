// Keyboard and mouse input: the held keys, the nav beacon a click sets, and
// the shop cursor. The world reads this object; it never touches the DOM.

import { SHOP } from './config.js';

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    scan: false,
    beacon: null,
    beaconScreen: null,
    clicked: null,
    shopIndex: 0,
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  KeyE: 'scan',
};

/** Wire the canvas and window to an input object. Returns an unbind function. */
export function bindInput(canvas, input, hooks) {
  const onDown = (event) => {
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyM') hooks.toggleMute();
    if (event.code === 'KeyP' || event.code === 'Escape') hooks.togglePause();
    if (event.code === 'Enter' || event.code === 'Space') hooks.confirm();
    if (event.code === 'KeyR') hooks.restart();
    if (event.code === 'Digit1') { input.shopIndex = 0; hooks.buy(); }
    if (event.code === 'Digit2') { input.shopIndex = 1; hooks.buy(); }
    if (event.code === 'Digit3') { input.shopIndex = 2; hooks.buy(); }
    if (event.code === 'Digit4') { input.shopIndex = 3; hooks.buy(); }
    if (event.code === 'Digit5') { input.shopIndex = 4; hooks.buy(); }
  };
  const onUp = (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  };
  const onClick = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    input.clicked = { x, y };
    hooks.click(x, y);
  };
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  canvas.addEventListener('click', onClick);
  return () => {
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    canvas.removeEventListener('click', onClick);
  };
}

/** Shop item names, for the HUD and the number keys. */
export function shopNames() {
  return SHOP.map((item) => item.name);
}
