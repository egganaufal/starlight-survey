// The screenshot scenes behind ?shot=start|play|explore|end. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by
// the autopilot, so the frame is what a real game looks like and the same
// seed always gives the same frame.

import { STEP } from './config.js';
import { autopilotInput } from './autopilot.js';
import { createInput } from './input.js';
import {
  SCREEN_OVER,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
  stepWorld,
} from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 19;
const EXPLORE_SECONDS = 44;
const END_LIMIT_SECONDS = 900;

/** Run the world forward under the autopilot for `seconds` of game time. */
function runFor(world, seconds, noScan) {
  const input = createInput();
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen === SCREEN_WIN || world.screen === SCREEN_OVER) break;
    autopilotInput(world, input);
    if (noScan) input.scan = false;
    stepWorld(world, input, STEP);
  }
}

/**
 * Set `world` to the named scene (start, play, explore or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.screen = SCREEN_PLAY;
  if (name === 'play') {
    runFor(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'explore') {
    runFor(world, EXPLORE_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    runFor(world, END_LIMIT_SECONDS);
    if (world.screen === SCREEN_WIN) return { screen: SCREEN_WIN };
    if (world.screen === SCREEN_OVER) return { screen: SCREEN_OVER };
    return { screen: SCREEN_PLAY };
  }
  // The title scene flies toward the first planet but never scans: the
  // mission has not started yet, so the HUD still reads a fresh survey.
  runFor(world, START_SECONDS, true);
  return { screen: SCREEN_TITLE };
}
