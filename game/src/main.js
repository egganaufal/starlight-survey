// Boot and the game loop. The page reads ?seed= (default 1) and ?shot=
// (start, play, explore, end) from its URL: a shot stages a deterministic
// scene of the real game for a screenshot and then holds it still.

import { BEST_KEY, SHOP, STEP, VIEW } from './config.js';
import {
  buyUpgrade,
  createWorld,
  EVENT_DOCK,
  EVENT_HIT,
  EVENT_OVER,
  EVENT_PICKUP,
  EVENT_RELIC,
  EVENT_SCAN,
  EVENT_WIN,
  SCREEN_OVER,
  SCREEN_PAUSE,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
  stepWorld,
  surveyedCount,
} from './world.js';
import { bindInput, createInput } from './input.js';
import { cameraFor, render } from './render.js';
import {
  createAudio,
  sfxBuy,
  sfxDock,
  sfxHit,
  sfxOver,
  sfxPickup,
  sfxRelic,
  sfxScan,
  sfxWin,
} from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');

const world = createWorld(seed);
world.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
const input = createInput();
const audio = createAudio();

let shotMode = false;
let paused = false;
let lastStatus = '';

function saveBest() {
  const best = Math.max(world.best || 0, world.score);
  world.best = best;
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Storage is a nicety; a failure must never break the game.
  }
}

function describeStatus() {
  const ship = world.ship;
  const text =
    world.screen === SCREEN_TITLE
      ? 'Starlight Survey. Press Enter or click to launch.'
      : world.screen === SCREEN_WIN
        ? 'Survey complete. Final score ' + world.score + '.'
        : world.screen === SCREEN_OVER
          ? 'Expedition lost. ' + world.endReason
          : 'Flying. Fuel ' + Math.floor(ship.fuel) + ', hull ' + Math.floor(ship.hull) +
            ', ' + surveyedCount(world) + ' of 6 planets surveyed, ' + ship.relics + ' of 3 relics.';
  if (text !== lastStatus) {
    lastStatus = text;
    status.textContent = text;
  }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(canvas.clientWidth * dpr);
  const h = Math.floor(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const scale = Math.min(w / VIEW.width, h / VIEW.height);
  const ox = (w - VIEW.width * scale) / 2;
  const oy = (h - VIEW.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}

function toWorld(sx, sy) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
  const ox = (rect.width - VIEW.width * scale) / 2;
  const oy = (rect.height - VIEW.height * scale) / 2;
  const cam = currentCamera();
  return {
    x: cam.x + (sx - ox) / scale,
    y: cam.y + (sy - oy) / scale,
  };
}

// The camera the renderer uses, recomputed the same way it is there.
function currentCamera() {
  return cameraFor(world, 1);
}

function launch() {
  if (world.screen === SCREEN_TITLE) {
    world.screen = SCREEN_PLAY;
    return true;
  }
  return false;
}

function restart() {
  const fresh = createWorld(seed + Math.floor(Math.random() * 1000));
  Object.assign(world, fresh);
  world.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  world.screen = SCREEN_PLAY;
  paused = false;
}

function buyAt(index) {
  if (!world.docked || world.screen !== SCREEN_PLAY) return;
  const item = SHOP[index];
  if (!item) return;
  if (buyUpgrade(world, item.key)) sfxBuy(audio);
}

const hooks = {
  toggleMute() {
    audio.muted = !audio.muted;
  },
  togglePause() {
    if (world.screen === SCREEN_PLAY) {
      world.screen = SCREEN_PAUSE;
      paused = true;
    } else if (world.screen === SCREEN_PAUSE) {
      world.screen = SCREEN_PLAY;
      paused = false;
    }
  },
  confirm() {
    if (launch()) return;
    if (world.screen === SCREEN_WIN || world.screen === SCREEN_OVER) restart();
  },
  restart() {
    if (world.screen !== SCREEN_TITLE) restart();
  },
  buy() {
    buyAt(input.shopIndex);
  },
  click(sx, sy) {
    if (launch()) return;
    if (world.screen === SCREEN_WIN || world.screen === SCREEN_OVER) {
      restart();
      return;
    }
    if (world.screen !== SCREEN_PLAY) return;
    // Shop rows are screen-space; a click there buys.
    if (world.docked) {
      const shopX = 400;
      const shopY = 500;
      const shopW = 480;
      if (sx >= shopX && sx <= shopX + shopW && sy >= shopY + 30 && sy <= shopY + 30 + SHOP.length * 26 + 12) {
        const index = Math.floor((sy - (shopY + 30) - 16) / 26);
        if (index >= 0 && index < SHOP.length) {
          input.shopIndex = index;
          buyAt(index);
          return;
        }
      }
    }
    const p = toWorld(sx, sy);
    input.beacon = { x: p.x, y: p.y };
  },
};

bindInput(canvas, input, hooks);

// --- screenshot mode: stage the scene once, then hold the frame ---
if (shot) {
  shotMode = true;
  const staged = stageShot(shot, world);
  world.screen = staged.screen;
  if (world.screen === SCREEN_WIN || world.screen === SCREEN_OVER) saveBest();
  resize();
  render(ctx, world, input.beacon);
  describeStatus();
} else {
  world.screen = SCREEN_TITLE;
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    resize();
    if (!paused && world.screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        const events = stepWorld(world, input, STEP);
        if (events & EVENT_SCAN) sfxScan(audio);
        if (events & EVENT_PICKUP) sfxPickup(audio);
        if (events & EVENT_HIT) sfxHit(audio);
        if (events & EVENT_RELIC) sfxRelic(audio);
        if (events & EVENT_DOCK) sfxDock(audio);
        if (events & EVENT_WIN) {
          sfxWin(audio);
          saveBest();
        }
        if (events & EVENT_OVER) {
          sfxOver(audio);
          saveBest();
        }
        if (world.screen !== SCREEN_PLAY) break;
      }
    }
    render(ctx, world, input.beacon);
    describeStatus();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener('resize', resize);
  resize();
}
