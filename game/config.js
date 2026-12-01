// Embermere's numbers in one place: the frame the camera draws, the day's length, the body's
// limits and the colours the moor is painted with. Nothing here knows about the DOM.

export const VIEW = { width: 1280, height: 480 };
export const WORLD_WIDTH = 2600;
export const HORIZON = 240;
export const WATERLINE = 336;

/** One full day-night turn of the moor, in seconds: short enough to feel the night come on. */
export const DAY_SECONDS = 168;

export const PLAYER = {
  width: 26,
  height: 62,
  speed: 168,
  jumpSpeed: 336,
  gravity: 980,
  reach: 76,
  torchLight: 132,
  attackSeconds: 0.32,
  attackCooldown: 0.46,
};

export const SURVIVAL = {
  hungerDrain: 0.42,
  hungerEat: 16,
  starveDamage: 1.4,
  regenPerSecond: 0.55,
  houndBite: 13,
};

export const HOUND = {
  speed: 96,
  lungeSpeed: 236,
  sightRange: 560,
  fearOfFire: 150,
  biteRange: 34,
  hp: 60,
};

/** Items the lamplighter can carry, with the verb the HUD shows for each. */
export const ITEM_KINDS = {
  reed: { name: 'Reed fiber', short: 'reed', tint: '#b9a15b' },
  wood: { name: 'Bog deadwood', short: 'wood', tint: '#7d5c3c' },
  flint: { name: 'Flint shard', short: 'flint', tint: '#8d97a3' },
  berry: { name: 'Emberberry', short: 'berry', tint: '#b8465a' },
  cap: { name: 'Embercap', short: 'cap', tint: '#d78a3e' },
  spear: { name: 'Flint spear', short: 'spear', tint: '#cdb894' },
  torch: { name: 'Reed torch', short: 'torch', tint: '#f0a445' },
  ration: { name: 'Dried ration', short: 'ration', tint: '#c98c56' },
  campfire: { name: 'Campfire', short: 'fire', tint: '#ff8a3c' },
  leanto: { name: 'Lean-to shelter', short: 'shelter', tint: '#9a7a4f' },
  fence: { name: 'Stake fence', short: 'fence', tint: '#8a6a45' },
};

/** What eating each food restores, and the line the HUD says when it is eaten. */
export const FOODS = {
  berry: { hunger: 13, health: 0, line: 'Emberberries: tart, warming.' },
  cap: { hunger: 19, health: 2, line: 'Embercaps: earthy, faintly hot.' },
  ration: { hunger: 41, health: 6, line: 'Dried ration: a meal that keeps.' },
};

/** Palette anchors by time of day, 0 is first light and 1 is the last of the night. */
export const SKY_KEYS = [
  { at: 0.00, top: '#20243f', low: '#7d5a63', sun: '#f2b46b', glow: 'rgba(242,180,107,0.30)' },
  { at: 0.10, top: '#3a4f74', low: '#d9a06a', sun: '#ffd79a', glow: 'rgba(255,206,140,0.34)' },
  { at: 0.28, top: '#5f86ab', low: '#cfd6c4', sun: '#fff3cf', glow: 'rgba(255,240,196,0.22)' },
  { at: 0.46, top: '#6d93b4', low: '#d9ddd0', sun: '#fff8dc', glow: 'rgba(255,248,214,0.20)' },
  { at: 0.58, top: '#4f6d93', low: '#e0a878', sun: '#ffcf8b', glow: 'rgba(255,196,120,0.30)' },
  { at: 0.66, top: '#2a3557', low: '#c2745c', sun: '#f79a5c', glow: 'rgba(240,138,86,0.28)' },
  { at: 0.74, top: '#141a35', low: '#583a52', sun: '#c46a52', glow: 'rgba(150,90,110,0.16)' },
  { at: 0.86, top: '#0b1128', low: '#242a44', sun: '#9fb2d8', glow: 'rgba(120,150,200,0.12)' },
  { at: 1.00, top: '#1d2340', low: '#77607a', sun: '#f2b46b', glow: 'rgba(242,180,107,0.26)' },
];

/** Moor colours: peat, moss, reed and water, kept together so every prop sits in one world. */
export const MOOR = {
  farRidge: '#2a3552',
  midRidge: '#243047',
  nearRidge: '#1d2733',
  peatDark: '#191d17',
  peat: '#2b3025',
  peatLit: '#454b33',
  moss: '#56653a',
  grass: '#7f8c4c',
  reed: '#a99a5e',
  water: '#2d4051',
  waterLit: '#b98a63',
  stone: '#6d7580',
};
