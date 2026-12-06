// The world: one seeded star system, the ship in it, and the rules that move
// both. Everything a screenshot shows — planets worth reaching, a resource
// figure, a log of what was found — is state this file owns.

import {
  ASTEROIDS,
  NODES,
  PLANETS,
  RELIC_SITES,
  SHIP,
  STATION,
  START,
  STORM,
  WORLD,
} from './config.js';
import { createRandom, int, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

export const EVENT_SCAN = 1;
export const EVENT_PICKUP = 2;
export const EVENT_HIT = 4;
export const EVENT_RELIC = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;
export const EVENT_DOCK = 64;

/** A log line the ship keeps: mission time, text, and a tone for its colour. */
export function logLine(world, text, tone) {
  world.log.unshift({ t: world.clock, text, tone: tone || 'info' });
  if (world.log.length > 9) world.log.length = 9;
}

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function makeStars(rng, count, width, height) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rng() * width,
      y: rng() * height,
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0, Math.PI * 2),
      layer: int(rng, 0, 2),
    });
  }
  return stars;
}

function makeNebulae(rng) {
  const tones = ['#1d4ed8', '#7c3aed', '#0e7490', '#be185d', '#065f46'];
  const blobs = [];
  for (let i = 0; i < 7; i += 1) {
    blobs.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 320, 640),
      color: tones[i % tones.length],
    });
  }
  return blobs;
}

function makePlanets(rng) {
  // Fixed anchor ring so the system always reads the same way, with a seeded
  // wobble so no two seeds play identically.
  const anchors = [
    { fx: 0.2, fy: 0.24 },
    { fx: 0.78, fy: 0.2 },
    { fx: 0.5, fy: 0.46 },
    { fx: 0.86, fy: 0.62 },
    { fx: 0.24, fy: 0.72 },
    { fx: 0.58, fy: 0.84 },
  ];
  return PLANETS.map((def, i) => {
    const a = anchors[i];
    return {
      ...def,
      x: a.fx * WORLD.width + range(rng, -120, 120),
      y: a.fy * WORLD.height + range(rng, -90, 90),
      surveyed: false,
      scan: 0,
      ring: def.key === 'noctis',
      moons: def.key === 'tessell' ? 1 : def.key === 'ember' ? 0 : int(rng, 0, 1),
      spin: range(rng, 0.05, 0.3) * (rng() < 0.5 ? -1 : 1),
      phase: rng() * Math.PI * 2,
    };
  });
}

function makeAsteroids(rng, planets) {
  const rocks = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    // Keep the belt clear of planets and of the station, so the opening run is fair.
    let x = 0;
    let y = 0;
    let clear = false;
    let tries = 0;
    while (!clear && tries < 24) {
      tries += 1;
      x = range(rng, 120, WORLD.width - 120);
      y = range(rng, 120, WORLD.height - 120);
      clear = planets.every((p) => distance(x, y, p.x, p.y) > p.radius + 170);
      clear = clear && distance(x, y, WORLD.width * 0.5, WORLD.height * 0.12) > 320;
    }
    rocks.push({
      x,
      y,
      r: range(rng, ASTEROIDS.minRadius, ASTEROIDS.maxRadius),
      vx: range(rng, -ASTEROIDS.speed, ASTEROIDS.speed),
      vy: range(rng, -ASTEROIDS.speed, ASTEROIDS.speed),
      rot: rng() * Math.PI * 2,
      spin: range(rng, -0.5, 0.5),
      verts: Array.from({ length: 9 }, () => range(rng, 0.72, 1.18)),
    });
  }
  return rocks;
}

function makeNodes(rng, planets) {
  const nodes = [];
  const kinds = [];
  for (let i = 0; i < NODES.crystals; i += 1) kinds.push('crystal');
  for (let i = 0; i < NODES.gas; i += 1) kinds.push('gas');
  for (const kind of kinds) {
    let x = 0;
    let y = 0;
    let clear = false;
    let tries = 0;
    while (!clear && tries < 24) {
      tries += 1;
      x = range(rng, 100, WORLD.width - 100);
      y = range(rng, 100, WORLD.height - 100);
      clear = planets.every((p) => distance(x, y, p.x, p.y) > p.radius + 90);
    }
    nodes.push({ kind, x, y, taken: false, phase: rng() * Math.PI * 2, bob: range(rng, 0.4, 1) });
  }
  return nodes;
}

function makeRelics(rng, planets) {
  return RELIC_SITES.map((site, i) => {
    const anchor = [
      { fx: 0.12, fy: 0.55 },
      { fx: 0.9, fy: 0.38 },
      { fx: 0.1, fy: 0.88 },
    ][i];
    return {
      ...site,
      x: anchor.fx * WORLD.width + range(rng, -80, 80),
      y: anchor.fy * WORLD.height + range(rng, -60, 60),
      taken: false,
      phase: rng() * Math.PI * 2,
    };
  });
}

/** Build a fresh world from a seed. The same seed always builds the same system. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const planets = makePlanets(rng);
  const world = {
    seed,
    clock: 0,
    screen: SCREEN_TITLE,
    ship: {
      x: WORLD.width * 0.5,
      y: WORLD.height * 0.12 + 90,
      vx: 0,
      vy: 0,
      angle: Math.PI / 2,
      fuel: START.fuel,
      hull: START.hull,
      credits: START.credits,
      data: START.data,
      relics: START.relics,
      minerals: 0,
      invulnerable: 0,
      thrusting: false,
      engine: false,
      scanner: false,
      shield: false,
    },
    station: { ...STATION, x: WORLD.width * 0.5, y: WORLD.height * 0.12 },
    planets,
    asteroids: makeAsteroids(rng, planets),
    nodes: makeNodes(rng, planets),
    relics: makeRelics(rng, planets),
    storm: {
      x: WORLD.width * 0.82,
      y: WORLD.height * 0.78,
      vx: STORM.drift,
      vy: -STORM.drift * 0.6,
      r: STORM.radius,
      phase: rng() * Math.PI * 2,
    },
    stars: makeStars(rng, 340, WORLD.width, WORLD.height),
    nebulae: makeNebulae(rng),
    log: [],
    score: 0,
    endReason: '',
    scanned: 0,
    docked: false,
    shopOpen: false,
    shopPick: 0,
    best: 0,
  };
  logLine(world, 'SS Astraea clears Orion Gate. The Veridia system is uncharted.', 'info');
  logLine(world, 'Mission: survey 6 planets, recover 3 relics, come home.', 'info');
  world.score = liveScore(world);
  return world;
}

export function surveyedCount(world) {
  return world.planets.filter((p) => p.surveyed).length;
}

export function missionComplete(world) {
  return surveyedCount(world) === PLANETS.length && world.ship.relics >= 3;
}

/** The running score: what the HUD shows while the mission is still flying. */
function liveScore(world) {
  return (
    world.ship.credits * 4 +
    world.ship.data * 3 +
    world.ship.minerals * 2 +
    world.ship.relics * 150 +
    Math.floor(world.ship.hull)
  );
}

function computeScore(world) {
  const timeBonus = Math.max(0, 2400 - Math.floor(world.clock) * 2);
  return liveScore(world) + timeBonus;
}

function nearestPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = distance(x, y, p.x, p.y) - p.radius;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, edge: bestD };
}

export function dockedAtStation(world) {
  return distance(world.ship.x, world.ship.y, world.station.x, world.station.y) < STATION.dockRange;
}

/** Buy the shop item under the cursor. Returns true when the purchase lands. */
export function buyUpgrade(world, key) {
  const prices = { fuel: 15, repair: 20, engine: 60, scanner: 50, shield: 45 };
  const owned = { engine: world.ship.engine, scanner: world.ship.scanner, shield: world.ship.shield };
  if (key !== 'fuel' && key !== 'repair' && owned[key]) return false;
  const price = prices[key];
  if (world.ship.credits < price) {
    logLine(world, 'Not enough credits for ' + key + ' (' + price + ' cr).', 'bad');
    return false;
  }
  world.ship.credits -= price;
  if (key === 'fuel') {
    world.ship.fuel = 100;
    logLine(world, 'Tanks refuelled at Orion Gate. −' + price + ' cr.', 'good');
  } else if (key === 'repair') {
    world.ship.hull = 100;
    logLine(world, 'Hull patched at Orion Gate. −' + price + ' cr.', 'good');
  } else if (key === 'engine') {
    world.ship.engine = true;
    logLine(world, 'Ion drive Mk II fitted. Thrust and top speed up.', 'good');
  } else if (key === 'scanner') {
    world.ship.scanner = true;
    logLine(world, 'Deep scanner fitted. Faster, longer scans.', 'good');
  } else if (key === 'shield') {
    world.ship.shield = true;
    logLine(world, 'Ablative shield fitted. Asteroid hits hurt half as much.', 'good');
  }
  return true;
}

/**
 * Step the world one fixed step. `input` carries the held keys and the nav
 * beacon. Returns a bitmask of events this step (scan, pickup, hit, win...).
 */
export function stepWorld(world, input, dt) {
  let events = 0;
  world.clock += dt;
  const ship = world.ship;
  const maxSpeed = ship.engine ? SHIP.maxSpeedUpgraded : SHIP.maxSpeed;
  const thrust = ship.engine ? SHIP.thrustUpgraded : SHIP.thrust;

  // --- steering: keyboard turns, a nav beacon steers itself ---
  let turning = 0;
  if (input.left) turning -= 1;
  if (input.right) turning += 1;
  if (turning === 0 && input.beacon) {
    const want = Math.atan2(input.beacon.y - ship.y, input.beacon.x - ship.x);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 0.08) turning = diff > 0 ? 1 : -1;
  }
  ship.angle += turning * SHIP.turnRate * dt;

  // --- thrust and brake ---
  let thrusting = input.up || (input.beacon && !input.left && !input.right);
  if (input.beacon) {
    const d = distance(ship.x, ship.y, input.beacon.x, input.beacon.y);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (d < 70 && speed < 60) thrusting = false;
    if (d < 26) {
      input.beacon = null;
    }
  }
  ship.thrusting = false;
  if (thrusting && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * thrust * dt;
    ship.vy += Math.sin(ship.angle) * thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.thrusting = true;
  }
  if (input.down) {
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > 1) {
      ship.vx -= (ship.vx / sp) * SHIP.brake * dt;
      ship.vy -= (ship.vy / sp) * SHIP.brake * dt;
      if (Math.hypot(ship.vx, ship.vy) < 4) {
        ship.vx = 0;
        ship.vy = 0;
      }
    }
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > WORLD.width - 30) { ship.x = WORLD.width - 30; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > WORLD.height - 30) { ship.y = WORLD.height - 30; ship.vy = -Math.abs(ship.vy) * 0.4; }
  if (ship.invulnerable > 0) ship.invulnerable -= dt;

  // --- planets slowly turn; the storm drifts and wraps around the system ---
  for (const p of world.planets) p.phase += p.spin * dt;
  world.storm.x += world.storm.vx * dt;
  world.storm.y += world.storm.vy * dt;
  if (world.storm.x < -STORM.radius) world.storm.x = WORLD.width + STORM.radius;
  if (world.storm.x > WORLD.width + STORM.radius) world.storm.x = -STORM.radius;
  if (world.storm.y < -STORM.radius) world.storm.y = WORLD.height + STORM.radius;
  if (world.storm.y > WORLD.height + STORM.radius) world.storm.y = -STORM.radius;

  // --- asteroids drift, spin, and hurt on impact ---
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < -60) rock.x = WORLD.width + 60;
    if (rock.x > WORLD.width + 60) rock.x = -60;
    if (rock.y < -60) rock.y = WORLD.height + 60;
    if (rock.y > WORLD.height + 60) rock.y = -60;
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.r + SHIP.radius && ship.invulnerable <= 0) {
      const hit = ship.shield ? Math.ceil(ASTEROIDS.damage / 2) : ASTEROIDS.damage;
      ship.hull = Math.max(0, ship.hull - hit);
      ship.invulnerable = 1.2;
      ship.vx += ((ship.x - rock.x) / (d || 1)) * 130;
      ship.vy += ((ship.y - rock.y) / (d || 1)) * 130;
      logLine(world, 'Asteroid strike! Hull −' + hit + ' (' + Math.floor(ship.hull) + ' left).', 'bad');
      events |= EVENT_HIT;
    }
  }

  // --- the radiation storm eats hull while the ship is inside it ---
  if (distance(ship.x, ship.y, world.storm.x, world.storm.y) < world.storm.r) {
    ship.hull = Math.max(0, ship.hull - STORM.hullDrain * dt);
    if (Math.floor(world.clock * 2) !== Math.floor((world.clock - dt) * 2)) {
      logLine(world, 'Radiation storm — hull draining. Get clear!', 'bad');
    }
  }

  // --- harvest nodes: fly through a crystal or a gas cloud (gas clouds are
  // broad and easy to scoop; crystals are small and need a closer pass) ---
  for (const node of world.nodes) {
    if (node.taken) continue;
    const grab = node.kind === 'gas' ? 52 : SHIP.pickupRadius;
    if (distance(ship.x, ship.y, node.x, node.y) < grab) {
      node.taken = true;
      if (node.kind === 'crystal') {
        ship.minerals += 1;
        ship.credits += NODES.crystalValue;
        logLine(world, 'Ferrite crystal recovered. +' + NODES.crystalValue + ' cr, minerals ' + ship.minerals + '.', 'good');
      } else {
        ship.fuel = Math.min(100, ship.fuel + NODES.gasFuel);
        logLine(world, 'Hydrogen cloud scooped. Fuel +' + NODES.gasFuel + '.', 'good');
      }
      events |= EVENT_PICKUP;
    }
  }

  // --- relic sites: drift close and the find is automatic ---
  for (const relic of world.relics) {
    if (relic.taken) continue;
    if (distance(ship.x, ship.y, relic.x, relic.y) < 70) {
      relic.taken = true;
      ship.relics += 1;
      ship.credits += 40;
      logLine(world, 'Relic recovered: ' + relic.name + '. ' + relic.blurb, 'good');
      logLine(world, 'Relics ' + ship.relics + '/3 — the archive pays +40 cr.', 'good');
      events |= EVENT_RELIC;
    }
  }

  // --- scanning: hold E inside a planet's scan ring ---
  const near = nearestPlanet(world, ship.x, ship.y);
  const scanRange = ship.scanner ? SHIP.scanRangeUpgraded : SHIP.scanRange;
  const scanRate = ship.scanner ? SHIP.scanRateUpgraded : SHIP.scanRate;
  if (near.planet && !near.planet.surveyed && near.edge < scanRange) {
    if (input.scan) {
      near.planet.scan = Math.min(1, near.planet.scan + scanRate * dt);
      if (near.planet.scan >= 1) {
        near.planet.surveyed = true;
        world.scanned += 1;
        ship.data += near.planet.yield;
        ship.credits += 25;
        logLine(world, 'Survey complete: ' + near.planet.name + ' (' + near.planet.kind + ').', 'good');
        logLine(world, near.planet.blurb + '  Data +' + near.planet.yield + ', +25 cr.', 'info');
        events |= EVENT_SCAN;
      }
    }
  } else {
    for (const p of world.planets) {
      if (!p.surveyed && p.scan > 0) p.scan = Math.max(0, p.scan - 0.1 * dt);
    }
  }

  // --- docking: near the station the shop opens and the ship is safe ---
  const wasDocked = world.docked;
  world.docked = dockedAtStation(world);
  if (world.docked && !wasDocked) {
    logLine(world, 'Docked at Orion Gate. Shop open — refuel, repair, upgrade.', 'info');
    events |= EVENT_DOCK;
  }
  if (world.docked) {
    ship.vx *= 1 - 3 * dt;
    ship.vy *= 1 - 3 * dt;
  }

  // --- win and lose (the running score is kept live for the HUD) ---
  world.score = liveScore(world);
  if (missionComplete(world)) {
    world.score = computeScore(world);
    world.screen = SCREEN_WIN;
    world.endReason = 'Survey complete — all six planets charted, all three relics home.';
    logLine(world, 'MISSION COMPLETE. Veridia is charted. Score ' + world.score + '.', 'good');
    events |= EVENT_WIN;
  } else if (ship.hull <= 0) {
    world.screen = SCREEN_OVER;
    world.endReason = 'Hull breach — the Astraea broke apart in the dark.';
    events |= EVENT_OVER;
  } else if (ship.fuel <= 0 && !world.docked) {
    world.screen = SCREEN_OVER;
    world.endReason = 'Out of fuel — adrift, with the stars going quiet.';
    events |= EVENT_OVER;
  }
  return events;
}

/** The nearest thing worth flying to: an unscanned planet, a relic, a node. */
export function nextTarget(world) {
  const ship = world.ship;
  let best = null;
  let bestD = Infinity;
  const consider = (x, y, weight, label) => {
    const d = distance(ship.x, ship.y, x, y) * weight;
    if (d < bestD) {
      bestD = d;
      best = { x, y, label };
    }
  };
  // Survival first: low fuel or a battered hull means the station and nothing
  // else — a survey is worthless if the ship never returns. Gas clouds are a
  // top-up on the way, never the rescue plan: the station is the only dock.
  if (ship.fuel < 30 || ship.hull < 40) {
    consider(world.station.x, world.station.y, 1, 'station');
    return best;
  }
  if (ship.fuel < 55) {
    consider(world.station.x, world.station.y, 0.6, 'station');
    for (const n of world.nodes) {
      if (!n.taken && n.kind === 'gas' && distance(ship.x, ship.y, n.x, n.y) < 700) {
        consider(n.x, n.y, 0.7, 'gas');
      }
    }
  }
  for (const p of world.planets) {
    if (!p.surveyed) consider(p.x, p.y, 1, 'planet:' + p.key);
  }
  for (const r of world.relics) {
    if (!r.taken) consider(r.x, r.y, 1.1, 'relic:' + r.name);
  }
  if (!best) {
    for (const n of world.nodes) {
      if (!n.taken) consider(n.x, n.y, 1.4, 'node');
    }
  }
  return best;
}
