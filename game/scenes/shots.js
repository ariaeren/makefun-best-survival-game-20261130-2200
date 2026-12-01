// The screenshot scenes. Each one takes a real Game, plays it forward with scripted input and the
// game's own actions — walk, gather, craft, raise, wait for nightfall — then hands back the same
// game object the player would be looking at. The cover is dusk: the sun still up on one side, the
// moon already over the reeds, a fire, a roof, a full satchel and hounds coming in.

import { Game } from '../game.js';
import { makeHound } from '../world/creatures.js';
import { placeStructure } from '../craft/building.js';
import { addItem, makeInventory } from '../survival/inventory.js';
import { clamp } from '../survival/player.js';
import { groundAt, moorHeightAt } from '../world/terrain.js';
import { VIEW, WORLD_WIDTH } from '../config.js';

/** Build the game a `?shot=name` query asks for, or a fresh moor at first light. */
export function setupShot(name, seed) {
  const game = new Game(seed);
  const builder = BUILDERS[name];
  if (builder === undefined) {
    game.reset({ day: 1, timeOfDay: 0.2, playerX: 520 });
    const input = scriptedInput();
    frameCamera(game);
    return { game, input };
  }
  return builder(game);
}

/** A stand-in for the keyboard: the scene sets what is held and which edges fire. */
function scriptedInput() {
  const state = { move: 0, edges: new Set(), swing: false };
  return {
    script: state,
    move() {
      return state.move;
    },
    jumpHeld() {
      return false;
    },
    consume(action) {
      if (!state.edges.has(action)) return false;
      state.edges.delete(action);
      return true;
    },
    consumeSwing() {
      const had = state.swing;
      state.swing = false;
      return had;
    },
    endFrame() {},
  };
}

function frameCamera(game) {
  game.camera.x = clamp(game.player.x - 470 + game.player.facing * 30, 0, WORLD_WIDTH - VIEW.width);
}

/** Raise one real structure where the scene wants it: the same call the player's F key makes, with
 * a one-slot satchel so the scene's full inventory is not disturbed by the build. */
function raiseAt(game, kind, x) {
  const hands = makeInventory([{ item: kind, count: 1 }]);
  const structure = placeStructure(hands, game.structures, kind, x - 54, 1);
  if (structure !== null) structure.x = x;
  return structure;
}

/** Set where the scene's herons wade, so a crop never cuts one in half or sets one on the player. */
function placeHerons(game, xs) {
  game.herons.forEach((heron, index) => {
    if (xs[index] === undefined) return;
    heron.x = xs[index];
    heron.state = 'wade';
    heron.wing = 0;
    heron.stateClock = 1.1 + index * 1.6;
    heron.y = groundAt(heron.x);
  });
}

function walkTo(game, input, targetX) {
  const direction = targetX > game.player.x ? 1 : -1;
  input.script.move = direction;
  let guard = 0;
  while (Math.abs(game.player.x - targetX) > 14 && guard < 900) {
    game.update(1 / 60, input);
    guard += 1;
  }
  input.script.move = 0;
  for (let index = 0; index < 8; index += 1) game.update(1 / 60, input);
}

const BUILDERS = {
  cover(game) {
    game.reset({ day: 3, timeOfDay: 0.632, playerX: 1198 });
    const input = scriptedInput();
    addItem(game.bag, 'reed', 7);
    addItem(game.bag, 'wood', 6);
    addItem(game.bag, 'flint', 4);
    addItem(game.bag, 'berry', 3);
    addItem(game.bag, 'cap', 2);
    addItem(game.bag, 'spear', 1);
    addItem(game.bag, 'torch', 1);
    addItem(game.bag, 'ration', 1);
    const shelter = raiseAt(game, 'leanto', 1362);
    const fire = raiseAt(game, 'campfire', 1276);
    raiseAt(game, 'fence', 1462);
    if (fire !== null) fire.fuel = 88;
    game.player.y = groundAt(game.player.x);
    game.player.facing = 1;
    game.player.health = 68;
    game.player.hunger = 54;
    game.player.spearOut = true;
    game.bag.selected = 5;
    const stalking = makeHound(1486, false);
    stalking.state = 'stalk';
    const lunging = makeHound(1612, true);
    lunging.state = 'lunge';
    lunging.dir = -1;
    lunging.stateClock = 0.1;
    game.hounds = [stalking, lunging];
    placeHerons(game, [900, 1012]);
    game.seconds = 12.4;
    frameCamera(game);
    game.update(1 / 60, input);
    frameCamera(game);
    game.player.spearOut = true;
    game.promptText = 'E · FEED THE FIRE (6 deadwood)';
    game.toast = '';
    return { game, input, shelter };
  },

  forage(game) {
    game.reset({ day: 2, timeOfDay: 0.415, playerX: 640 });
    const input = scriptedInput();
    // A fire still burning near the reeds, and a roof standing behind it: at cell size the frame
    // must read as a camp being worked, not as an empty morning.
    const backfire = raiseAt(game, 'campfire', 744);
    if (backfire !== null) backfire.fuel = 74;
    raiseAt(game, 'leanto', 944);
    addItem(game.bag, 'reed', 3);
    addItem(game.bag, 'wood', 2);
    addItem(game.bag, 'flint', 1);
    addItem(game.bag, 'berry', 2);
    game.player.health = 92;
    game.player.hunger = 71;
    let reed = null;
    let bestGap = Infinity;
    for (const node of game.nodes) {
      if (node.kind !== 'reed' || moorHeightAt(node.x) > 334) continue;
      const gap = Math.abs(node.x - 760);
      if (gap < bestGap) {
        bestGap = gap;
        reed = node;
      }
    }
    if (reed !== null) {
      walkTo(game, input, reed.x + 46);
      reed.taken = 0.2; // just cut: the clump is stripped and already growing back
    }
    placeHerons(game, [1000, 1100]);
    // A third heron lifts off the pool, wings up, so the shallow water is alive at any size.
    const rising = game.herons[0] ? { ...game.herons[0], x: 902, y: groundAt(902), state: 'flee', stateClock: 0.2, wing: 1, dir: 1, bob: 0.9 } : null;
    if (rising !== null) game.herons.push(rising);
    game.showHint = false;
    game.player.facing = 1;
    game.seconds = 31.2;
    game.player.facing = -1;
    game.promptText = game.contextPrompt() || 'E · GATHER REEDS';
    frameCamera(game);
    game.update(1 / 60, input);
    game.camera.x = clamp(game.player.x - 470 + game.player.facing * 30 - 40, 0, WORLD_WIDTH - VIEW.width);
    game.promptText = game.contextPrompt() || 'E · GATHER REEDS';
    // The haul reads in the world and in the HUD at once.
    if (reed !== null) {
      game.spawnPickupFx(reed.x - 6, reed.y - 74, '+2 REEDS');
      for (const floater of game.floaters) floater.clock = 0.18;
      for (const spark of game.sparks) spark.clock = 0.12;
    }
    game.toast = '';
    return { game, input };
  },

  workshop(game) {
    game.reset({ day: 3, timeOfDay: 0.6, playerX: 1420 });
    const input = scriptedInput();
    addItem(game.bag, 'reed', 5);
    addItem(game.bag, 'wood', 9);
    addItem(game.bag, 'flint', 5);
    addItem(game.bag, 'berry', 2);
    addItem(game.bag, 'cap', 3);
    addItem(game.bag, 'spear', 1);
    addItem(game.bag, 'torch', 1);
    raiseAt(game, 'leanto', 1564);
    const fire = raiseAt(game, 'campfire', 1356);
    if (fire !== null) fire.fuel = 74;
    game.player.y = groundAt(game.player.x);
    game.player.health = 84;
    game.player.hunger = 64;
    game.player.spearOut = true;
    game.bag.selected = 5;
    game.craftingOpen = true;
    placeHerons(game, [1160, 1252]);
    game.seconds = 8.6;
    frameCamera(game);
    game.update(1 / 60, input);
    frameCamera(game);
    game.craftingOpen = true;
    game.player.spearOut = true;
    game.promptText = 'WORKSHOP · CLICK A RECIPE · C TO CLOSE';
    game.toast = '';
    return { game, input };
  },

  night(game) {
    game.reset({ day: 4, timeOfDay: 0.86, playerX: 1180 });
    const input = scriptedInput();
    addItem(game.bag, 'reed', 4);
    addItem(game.bag, 'wood', 3);
    addItem(game.bag, 'flint', 2);
    addItem(game.bag, 'spear', 1);
    addItem(game.bag, 'torch', 1);
    addItem(game.bag, 'ration', 2);
    raiseAt(game, 'leanto', 1400);
    const fire = raiseAt(game, 'campfire', 1310);
    if (fire !== null) fire.fuel = 62;
    game.player.y = groundAt(game.player.x);
    game.player.facing = -1;
    game.player.health = 41;
    game.player.hunger = 33;
    game.player.spearOut = true;
    game.bag.selected = 3;
    placeHerons(game, [-260, 3010]);
    game.seconds = 51.7;
    frameCamera(game);
    game.update(1 / 60, input);
    frameCamera(game);
    // The lunging hound is caught on the spear this instant: a recoil, a red flank, a hit
    // number and a spray of embers. The other still stalks, so the threat stays on screen.
    const lunger = makeHound(1102, true);
    lunger.state = 'lunge';
    lunger.dir = 1;
    lunger.stateClock = 0.12;
    // One alpha at the spear reads at any size; the rest of the pack stays out in the dark.
    game.hounds = [lunger];
    game.player.facing = -1;
    game.swing();
    game.player.attackClock = 0.18;
    lunger.hurtClock = 0.26;
    for (const floater of game.floaters) floater.clock = 0.12;
    for (const spark of game.sparks) spark.clock = 0.1;
    for (const flash of game.flashes) flash.clock = 0.07;
    game.player.spearOut = true;
    game.promptText = '';
    game.toast = '';
    return { game, input };
  },
};

export function shotNames() {
  return Object.keys(BUILDERS);
}
