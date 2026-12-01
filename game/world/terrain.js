// The moor itself: a rolling peat floor, the pools that gather in its hollows, and the things that
// grow on it — reed beds, emberberry bushes, flint outcrops, fallen deadwood and embercap rings.
// Deterministic from a seed, so a screenshot scene is the same frame every run.

import { MOOR, WATERLINE, WORLD_WIDTH } from '../config.js';

const NODE_KINDS = {
  reed: { item: 'reed', label: 'reeds', one: 'reed', yield: [1, 2], regrow: 74, reach: 62 },
  bush: { item: 'berry', label: 'emberberries', one: 'emberberry', yield: [1, 2], regrow: 96, reach: 54 },
  rock: { item: 'flint', label: 'flint', one: 'flint', yield: [1, 2], regrow: 130, reach: 58 },
  deadwood: { item: 'wood', label: 'deadwood', one: 'deadwood', yield: [1, 2], regrow: 88, reach: 66 },
  caps: { item: 'cap', label: 'embercaps', one: 'embercap', yield: [1, 2], regrow: 110, reach: 48 },
};

export function nodeKind(kind) {
  return NODE_KINDS[kind];
}

/** A small deterministic generator (mulberry32): same seed, same moor. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The moor's floor at x: slow swells, a low hollow for the pool, and a knoll for the camp. */
export function moorHeightAt(x) {
  const swell = Math.sin(x * 0.0042) * 17 + Math.sin(x * 0.0113 + 1.7) * 8 + Math.sin(x * 0.0021 + 4.1) * 12;
  const hollow = 96 * Math.exp(-1 * (((x - 900) / 300) ** 2));
  const knoll = -20 * Math.exp(-1 * (((x - 1660) / 210) ** 2));
  return 298 + swell + hollow + knoll;
}

/** Water lies in the low ground: the pool mouths at x, drawn where the floor sinks under the line. */
export function poolDepthAt(x) {
  return Math.max(0, moorHeightAt(x) - WATERLINE);
}

/** Where the ground meets the sky at x (the floor the lamplighter walks on). */
export function groundAt(x) {
  return Math.min(WATERLINE, moorHeightAt(x));
}

/** Lay out the moor's gathering nodes, denser near the camp and thinning toward the far reeds. */
export function scatterGatheringNodes(seed) {
  const next = seededRandom(seed);
  const nodes = [];
  const kinds = ['reed', 'reed', 'bush', 'rock', 'deadwood', 'caps'];
  let x = 190;
  while (x < WORLD_WIDTH - 170) {
    const roll = next();
    const kind = kinds[Math.floor(roll * kinds.length) % kinds.length];
    const scale = 0.82 + next() * 0.42;
    if (poolDepthAt(x) < 26) {
      nodes.push({ kind, x, y: moorHeightAt(x), scale, taken: 0, sway: next() * Math.PI * 2 });
    }
    x += 118 + next() * 132;
  }
  return nodes;
}

/**
 * Take what a node gives. Matures the node's regrowth clock and returns the item id and count, or
 * null when the node is bare, out of reach, or full of a different season.
 */
export function harvestNode(node, standingX) {
  if (node.taken > 0) return null;
  const kind = NODE_KINDS[node.kind];
  if (Math.abs(node.x - standingX) > kind.reach) return null;
  node.taken = 0.0001;
  const count = kind.yield[0] + (node.scale > 1.08 ? 1 : 0);
  return { item: kind.item, count };
}

/** Push each bare node's regrowth clock forward. */
export function regrowNodes(nodes, dt) {
  for (const node of nodes) {
    if (node.taken <= 0) continue;
    const kind = NODE_KINDS[node.kind];
    node.taken += dt / kind.regrow;
    if (node.taken >= 1) node.taken = 0;
  }
}

/** A node is drawn bare while its clock is under way, hiding through the first third of it. */
export function nodeIsBare(node) {
  return node.taken > 0 && node.taken < 0.34;
}

export function moorPalette() {
  return MOOR;
}
