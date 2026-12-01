// The lamplighter's body: a walk that has weight, a jump, hunger that eats into health, the food
// that keeps it off, and the two ways to answer a hound — the spear's reach and the torch's light.

import { FOODS, PLAYER, SURVIVAL, WORLD_WIDTH } from '../config.js';
import { groundAt } from '../world/terrain.js';
import { itemCount, removeItem } from './inventory.js';

export function makePlayer(x) {
  return {
    x,
    y: groundAt(x),
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: true,
    health: 100,
    hunger: 88,
    torchLit: false,
    attackClock: 0,
    attackCooldown: 0,
    hurtClock: 0,
    stepClock: 0,
    breathClock: 0,
    restClock: 0,
  };
}

/** Walk and jump. `move` is -1, 0 or 1; `jump` is a fresh press. */
export function stepPlayer(player, move, jump, dt) {
  player.attackClock = Math.max(0, player.attackClock - dt);
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.hurtClock = Math.max(0, player.hurtClock - dt);

  const target = move * PLAYER.speed;
  const easing = player.onGround ? 12 : 6;
  player.vx += (target - player.vx) * Math.min(1, easing * dt);
  if (Math.abs(move) > 0.1) player.facing = move > 0 ? 1 : -1;

  if (jump && player.onGround) {
    player.vy = -PLAYER.jumpSpeed;
    player.onGround = false;
  }

  player.vy += PLAYER.gravity * dt;
  player.x = clamp(player.x + player.vx * dt, 40, WORLD_WIDTH - 40);
  player.y += player.vy * dt;

  const floor = groundAt(player.x);
  if (player.y >= floor) {
    player.y = floor;
    player.vy = 0;
    player.onGround = true;
  }

  const pace = Math.abs(player.vx);
  player.stepClock += (pace / PLAYER.speed) * dt * 9;
  player.breathClock += dt;
  return { pace, moving: pace > 20, landed: player.onGround };
}

/** Hunger drains by the second; an empty stomach gnaws at health, a full one mends it. */
export function feedBody(player, dt) {
  player.hunger = Math.max(0, player.hunger - SURVIVAL.hungerDrain * dt);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - SURVIVAL.starveDamage * dt);
    return { starving: true };
  }
  // A body already at zero health is dead, not quietly mending: without this guard a full belly
  // out-heals every bite the moment health touches zero, and the hounds can never take their due.
  if (player.health > 0 && player.hunger > 55 && player.health < 100) {
    player.health = Math.min(100, player.health + SURVIVAL.regenPerSecond * dt);
  }
  return { starving: false };
}

/** Eat one of something from the satchel. Returns the line to show, or null when it is not food. */
export function eatFood(player, bag, item) {
  const food = FOODS[item];
  if (food === undefined) return null;
  if (!removeItem(bag, item, 1)) return null;
  player.hunger = Math.min(100, player.hunger + food.hunger);
  player.health = Math.min(100, player.health + food.health);
  return food.line;
}

export function takeBite(player, damage) {
  player.health = Math.max(0, player.health - damage);
  player.hurtClock = 0.4;
  return player.health <= 0;
}

/** The reach and the bite of the swing that is ready now. */
export function strikeProfile(player, bag) {
  const spear = itemCount(bag, 'spear') > 0;
  return {
    damage: spear ? 34 : player.torchLit ? 16 : 11,
    reach: spear ? PLAYER.reach + 26 : PLAYER.reach,
    kind: spear ? 'spear' : player.torchLit ? 'torch' : 'fist',
  };
}

export function beginSwing(player, bag) {
  if (player.attackCooldown > 0) return null;
  player.attackClock = PLAYER.attackSeconds;
  player.attackCooldown = PLAYER.attackCooldown;
  return strikeProfile(player, bag);
}

/** Rest under the lean-to: health back, and the hunger it costs to sleep. */
export function restUnderRoof(player) {
  player.health = Math.min(100, player.health + 46);
  player.hunger = Math.max(4, player.hunger - 16);
  player.restClock = 0.7;
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
