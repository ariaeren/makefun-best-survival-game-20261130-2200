// What the lamplighter builds: a campfire that burns down unless fed, a stake fence that takes a
// lunge and breaks, and a lean-to that carries the night through to morning. Structures stand in
// the world where they were raised and never move.

import { groundAt } from '../world/terrain.js';
import { removeItem } from '../survival/inventory.js';

/** Structures keep a little apart, so a fire and its shelter read as one camp. */
export function canPlaceAt(structures, kind, x) {
  if (x < 120 || x > 2480) return false;
  const spacing = kind === 'campfire' ? 74 : 58;
  return structures.every((structure) => Math.abs(structure.x - x) > spacing);
}

/** Raise one structure from the satchel's placeable item, a stride ahead of the lamplighter. */
export function placeStructure(bag, structures, kind, playerX, facing) {
  const x = Math.round(playerX + facing * 54);
  if (!canPlaceAt(structures, kind, x)) return null;
  if (removeItem(bag, kind, 1) === false) return null;
  const structure = {
    kind,
    x,
    y: groundAt(x),
    fuel: kind === 'campfire' ? FIRE_SECONDS : 0,
    hp: kind === 'fence' ? 3 : 0,
    sway: (x * 0.013) % 1,
  };
  structures.push(structure);
  return structure;
}

/** A campfire burns down; a stake fence stays whole until something breaks it. */
const FIRE_SECONDS = 104;

/** What a campfire has left of its burn, 0 to 1: the fuel the FIRE bar spends. */
export function fireLevel(structure) {
  return Math.max(0, Math.min(1, structure.fuel / FIRE_SECONDS));
}

export function updateStructures(structures, dt) {  for (const structure of structures) {
    if (structure.kind !== 'campfire') continue;
    if (structure.fuel > 0) structure.fuel = Math.max(0, structure.fuel - dt);
  }
}

/** Feed the nearest fire a stick of deadwood: a tenth of a night's burn per stick. */
export function feedFire(structures, x) {
  for (const structure of structures) {
    if (structure.kind !== 'campfire') continue;
    if (Math.abs(structure.x - x) > 74) continue;
    structure.fuel = Math.min(FIRE_SECONDS, structure.fuel + 26);
    return true;
  }
  return false;
}

export function nearestOfKind(structures, kind, x) {
  let best = null;
  let bestDistance = Infinity;
  for (const structure of structures) {
    if (structure.kind !== kind) continue;
    const distance = Math.abs(structure.x - x);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = structure;
    }
  }
  return best;
}

/** A hound's lunge meets the nearest whole stake fence between it and the lamplighter. */
export function breakFenceOnLunge(structures, houndX, playerX) {
  const low = Math.min(houndX, playerX);
  const high = Math.max(houndX, playerX);
  for (const structure of structures) {
    if (structure.kind !== 'fence' || structure.hp <= 0) continue;
    if (structure.x < low || structure.x > high) continue;
    structure.hp -= 1;
    return structure.hp <= 0 ? 'broken' : 'struck';
  }
  return null;
}
