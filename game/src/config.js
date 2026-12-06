// Every tuning number, colour, name and price in one place. The world is a
// fixed logical star system (WORLD_W x WORLD_H); the renderer scales it to the
// window through a camera that follows the ship, so no rule below depends on
// the screen size.

export const WORLD = { width: 4600, height: 3200 };
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 15,
  turnRate: 3.4,
  thrust: 260,
  thrustUpgraded: 360,
  brake: 200,
  maxSpeed: 340,
  maxSpeedUpgraded: 430,
  fuelBurn: 1.1,
  fuelBurnUpgraded: 1.0,
  scanRange: 190,
  scanRangeUpgraded: 260,
  scanRate: 0.45,
  scanRateUpgraded: 0.7,
  pickupRadius: 34,
};

export const START = { fuel: 100, hull: 100, credits: 40, data: 0, relics: 0 };

/** Planets of the Veridia system, in survey order. Positions are seeded, so a
 *  seed always builds the same system; names, colours and yields are fixed. */
export const PLANETS = [
  { key: 'ember', name: 'Ember Prime', kind: 'Lava world', color: '#ff7a3c', accent: '#ffb347', radius: 74, yield: 60, blurb: 'Rivers of molten ferrite. The crust sings at 900K.' },
  { key: 'tessell', name: 'Tessell', kind: 'Ocean world', color: '#3fa9f5', accent: '#7dd8ff', radius: 66, yield: 55, blurb: 'One endless ocean. Something vast moves under the ice caps.' },
  { key: 'kestrel', name: 'Kestrel', kind: 'Desert world', color: '#e8b34b', accent: '#ffe08a', radius: 58, yield: 50, blurb: 'Aurum dunes under twin suns. Old rover tracks, no rover.' },
  { key: 'noctis', name: 'Noctis', kind: 'Gas giant', color: '#b388eb', accent: '#d9b8ff', radius: 104, yield: 70, blurb: 'Helium-3 storms circle a calm eye the size of a moon.' },
  { key: 'cinder', name: 'Cinder Hollow', kind: 'Ice world', color: '#a8e6e3', accent: '#e6fffa', radius: 52, yield: 45, blurb: 'Cryo geysers vent into a sky that never thaws.' },
  { key: 'veil', name: "Kessler's Veil", kind: 'Shattered ring', color: '#9aa7b8', accent: '#d7dee8', radius: 46, yield: 65, blurb: 'A moon, broken. Its fragments still keep formation.' },
];

export const STATION = { name: 'Orion Gate', radius: 46, dockRange: 150 };

export const RELIC_SITES = [
  { name: 'The Wandering Saint', blurb: 'A derelict ark, cold for a century. Its vault is intact.' },
  { name: 'The Whisper', blurb: 'A signal with no source, repeating a prime-number lullaby.' },
  { name: 'Beacon K-9', blurb: 'A lost survey beacon, still blinking its finder home.' },
];

export const NODES = { crystals: 26, gas: 18, crystalValue: 6, gasFuel: 18 };
export const ASTEROIDS = { count: 28, minRadius: 10, maxRadius: 30, damage: 6, speed: 26 };
export const STORM = { radius: 260, hullDrain: 2.0, drift: 14 };

export const SHOP = [
  { key: 'fuel', name: 'Refuel', desc: 'Fill the tanks to 100', price: 15, repeat: true },
  { key: 'repair', name: 'Hull repair', desc: 'Patch the hull to 100', price: 20, repeat: true },
  { key: 'engine', name: 'Ion drive Mk II', desc: '+thrust, +top speed', price: 60, repeat: false },
  { key: 'scanner', name: 'Deep scanner', desc: '+scan range and speed', price: 50, repeat: false },
  { key: 'shield', name: 'Ablative shield', desc: 'Halves asteroid damage', price: 45, repeat: false },
];

export const PALETTE = {
  space: '#04060d',
  panel: 'rgba(8, 16, 32, 0.82)',
  panelEdge: 'rgba(125, 211, 252, 0.35)',
  text: '#e8f1ff',
  muted: '#93a7c4',
  accent: '#7dd3fc',
  gold: '#fbbf24',
  good: '#4ade80',
  warn: '#f87171',
  fuel: '#38bdf8',
  hull: '#4ade80',
  credit: '#fbbf24',
  data: '#c084fc',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-survey.best';
