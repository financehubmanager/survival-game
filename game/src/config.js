// Every tuning number, colour and recipe in one place. The viewport is a fixed 1280x720
// logical area; the camera pans over a larger world, so no rule below depends on the screen
// size. EMBERFALL is an original top-down survival game: gather by day, craft by dusk,
// hold the fire line when the wolves come at night.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2560, height: 1600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One full day (dawn to dawn) in seconds of play. */
export const DAY_LENGTH = 90;
/** Fraction of the day that is night (wolves hunt, warmth drains). */
export const NIGHT_START = 0.62;
export const NIGHT_END = 0.96;

export const PLAYER = {
  radius: 16,
  speed: 230,
  gatherRange: 64,
  gatherTime: 0.55,
  attackRange: 78,
  attackArc: 1.9,
  attackCooldown: 0.45,
  invulnerable: 0.8,
};

export const VITALS = {
  max: 100,
  hungerDrain: 100 / 240,
  warmthDrainDay: 100 / 600,
  warmthDrainNight: 100 / 150,
  warmthDrainRain: 100 / 240,
  fireWarmth: 26,
  shelterRegen: 2.2,
  starveDamage: 2.5,
  freezeDamage: 2.5,
};

export const WOLF = {
  radius: 15,
  speed: 165,
  alphaSpeed: 185,
  damage: 12,
  alphaDamage: 18,
  health: 2,
  alphaHealth: 3,
  attackRange: 34,
  attackCooldown: 1.1,
  fireFear: 190,
  maxPack: 6,
};

export const DEER = { radius: 13, speed: 150, fleeRange: 150 };

/** Resource nodes: how many hits to fell, what each hit yields, how long to regrow. */
export const NODE = {
  tree: { hits: 3, yieldWood: 2, regrow: 120 },
  rock: { hits: 3, yieldStone: 2, regrow: 150 },
  bush: { hits: 1, yieldBerry: 3, regrow: 90 },
  grass: { hits: 1, yieldFiber: 2, regrow: 45 },
};

export const RECIPES = {
  campfire: { wood: 5, stone: 3, label: 'Campfire', hint: 'Light + warmth. Wolves keep their distance.' },
  torch: { wood: 2, fiber: 1, label: 'Torch', hint: 'Carry light. Slows the cold at night.' },
  spear: { wood: 3, stone: 2, label: 'Spear', hint: 'Fight back. Space to strike.' },
  meal: { berry: 2, label: 'Cooked Meal', hint: 'Needs a campfire near. +35 hunger, +10 health.' },
  shelter: { wood: 8, fiber: 2, label: 'Shelter', hint: 'Rest inside to heal and warm up.' },
};

export const MODES = {
  settler: { label: 'Settler', hunger: 0.7, wolves: 0.6, damage: 0.7, hint: 'A gentle first winter.' },
  survivor: { label: 'Survivor', hunger: 1, wolves: 1, damage: 1, hint: 'The intended hunt.' },
  ashen: { label: 'Ashen', hunger: 1.4, wolves: 1.5, damage: 1.3, hint: 'The pack never sleeps.' },
};

export const OBJECTIVES = [
  { id: 'wood', label: 'Gather 8 wood', target: 8 },
  { id: 'fire', label: 'Build a campfire', target: 1 },
  { id: 'spear', label: 'Craft a spear', target: 1 },
  { id: 'meal', label: 'Cook a meal', target: 1 },
  { id: 'night1', label: 'Survive Night 1', target: 1 },
  { id: 'day3', label: 'Reach Day 3', target: 1 },
];

export const PALETTE = {
  backdrop: '#0d1210',
  grass: '#4a7a3f',
  grassDark: '#3d6a35',
  grassLight: '#5d8f4c',
  dirt: '#7a5c3e',
  path: '#8a6a45',
  pond: '#2e6f8e',
  pondDeep: '#245a75',
  pine: '#2c5a2e',
  pineDark: '#22461f',
  pineSnow: '#7fae8a',
  trunk: '#5a3d24',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berry: '#c94f6d',
  bush: '#3f7a3a',
  grassTuft: '#b8c95a',
  player: '#e8b34b',
  playerDark: '#8a5a2e',
  cloak: '#7a4a8a',
  wolf: '#7d838d',
  wolfDark: '#565b64',
  alpha: '#4a4f58',
  deer: '#a8763e',
  fire: '#ff9a2e',
  fireCore: '#ffd23e',
  ember: '#ff6a1e',
  night: '#0a1226',
  hud: '#1c241c',
  hudEdge: '#3d4a35',
  text: '#f2ead8',
  muted: '#b8ac93',
  danger: '#ff5a4a',
  good: '#7ddb6a',
  gold: '#ffd23e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall.best';
