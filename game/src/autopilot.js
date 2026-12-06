// The autopilot: flies the ship the way a careful player would, so the
// screenshot scenes are frames of a real game, not posed pictures. It picks
// the nearest unfinished job, steers toward it with arrival braking, keeps
// clear of the radiation storm, and holds the scanner down inside a
// planet's scan ring. Docked, it shops like a player.

import { SHIP } from './config.js';
import { buyUpgrade, nextTarget } from './world.js';

/**
 * Fill one input frame from the world state. Returns the input object, so the
 * caller can pass it straight into stepWorld.
 */
export function autopilotInput(world, input) {
  const ship = world.ship;
  const maxSpeed = ship.engine ? SHIP.maxSpeedUpgraded : SHIP.maxSpeed;
  input.up = false;
  input.down = false;
  input.left = false;
  input.right = false;
  input.scan = false;
  input.beacon = null;

  // Docked at Orion Gate: top up fuel and hull first, then spend spare
  // credits on upgrades.
  if (world.docked) {
    if (ship.fuel < 90 && ship.credits >= 15) buyUpgrade(world, 'fuel');
    if (ship.hull < 90 && ship.credits >= 20) buyUpgrade(world, 'repair');
    if (ship.credits > 100 && !ship.engine) buyUpgrade(world, 'engine');
    if (ship.credits > 100 && !ship.scanner) buyUpgrade(world, 'scanner');
    if (ship.credits > 80 && !ship.shield) buyUpgrade(world, 'shield');
  }

  // Keep clear of the storm: steer to a point outside it, away from its heart.
  let target = nextTarget(world);
  if (!target) return input;
  const stormD = Math.hypot(ship.x - world.storm.x, ship.y - world.storm.y);
  if (stormD < world.storm.r + 260) {
    const away = Math.atan2(ship.y - world.storm.y, ship.x - world.storm.x);
    target = {
      x: world.storm.x + Math.cos(away) * (world.storm.r + 340),
      y: world.storm.y + Math.sin(away) * (world.storm.r + 340),
      label: 'clear-storm',
    };
  }

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  let want = Math.atan2(dy, dx);
  // Dodge the nearest rock on a collision course: turn away from it and burn.
  for (const rock of world.asteroids) {
    const rx = rock.x - ship.x;
    const ry = rock.y - ship.y;
    const rd = Math.hypot(rx, ry);
    if (rd > 170 || rd < 1) continue;
    const closing = ((ship.vx - rock.vx) * rx + (ship.vy - rock.vy) * ry) / rd;
    if (closing > 40) {
      want = Math.atan2(-ry, -rx);
      break;
    }
  }
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const aligned = Math.abs(diff) < 0.22;
  if (!aligned) {
    if (diff > 0) input.right = true;
    else input.left = true;
  }

  // Arrival braking: the closer the target, the slower the ship should be —
  // kill speed early, then creep in, or the ship orbits the target forever.
  const speed = Math.hypot(ship.vx, ship.vy);
  const wantSpeed = Math.min(maxSpeed, dist * 1.1);
  const along = (ship.vx * dx + ship.vy * dy) / (dist || 1);
  if (dist < 260 && speed > 90) input.down = true;
  else if (along > wantSpeed + 25) input.down = true;
  else if (aligned && dist > 60) input.up = true;
  else if (!aligned && speed < 40) input.up = true;

  // Scan when a planet is in range: the world only counts held scans, and
  // the ship should sit still while the beam works.
  for (const p of world.planets) {
    if (p.surveyed) continue;
    const edge = Math.hypot(ship.x - p.x, ship.y - p.y) - p.radius;
    const range = ship.scanner ? SHIP.scanRangeUpgraded : SHIP.scanRange;
    if (edge < range * 0.9) {
      input.scan = true;
      input.up = false;
      input.down = speed > 30;
      break;
    }
  }
  return input;
}
