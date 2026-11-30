// The gloam hounds: they walk in when the light goes. They stalk at a distance, break into a lunge
// when the lamplighter turns their back, and shy away from a burning campfire or a raised torch —
// except the bold ones, marked by a pale streak across the shoulders.

import { HOUND, SURVIVAL } from '../config.js';
import { groundAt } from './terrain.js';

let houndSerial = 0;

/** One hound at the edge of the moor, ready to stalk. */
export function makeHound(x, bold) {
  houndSerial += 1;
  return {
    id: houndSerial,
    x,
    y: groundAt(x),
    vx: 0,
    dir: 1,
    hp: HOUND.hp * (bold ? 1.5 : 1),
    bold,
    state: 'stalk',
    stateClock: 0,
    biteClock: 0,
    hurtClock: 0,
    growl: 0,
    dead: false,
  };
}

/** Call a pack in from both ends of the moor once the dark is deep enough. */
export function spawnNightPack(timeOfDay, existing, playerX) {
  const hounds = [];
  const deep = timeOfDay > 0.78 || timeOfDay < 0.04;
  const want = deep ? 3 : 2;
  const alive = existing.filter((hound) => !hound.dead).length;
  const room = Math.max(0, want - alive);
  for (let index = 0; index < room; index += 1) {
    const fromLeft = playerX > 700 ? index % 2 === 0 : index % 2 !== 0;
    const x = fromLeft ? Math.max(60, playerX - 620 - index * 90) : Math.min(2540, playerX + 620 + index * 90);
    hounds.push(makeHound(x, deep && index === 0));
  }
  return hounds;
}

/**
 * A hound's step: stalk, lunge, snap, recoil. Returns what it did to the lamplighter this frame
 * ({ bite: damage } or null) plus whether it made a sound, which the scene's mix plays.
 */
export function stepHound(hound, player, fireX, dt) {
  if (hound.dead) return null;
  hound.stateClock += dt;
  hound.biteClock = Math.max(0, hound.biteClock - dt);
  hound.hurtClock = Math.max(0, hound.hurtClock - dt);
  if (hound.hurtClock > 0) return null;

  const dx = player.x - hound.x;
  const distance = Math.abs(dx);
  const facing = dx >= 0 ? 1 : -1;
  const nearFire = fireX !== null && Math.abs(fireX - hound.x) < HOUND.fearOfFire;
  const nearTorch = player.torchLit && distance < 190;
  const afraid = (nearFire || nearTorch) && !hound.bold;

  if (afraid) {
    hound.state = 'shy';
    hound.x -= facing * HOUND.speed * 0.7 * dt;
  } else if (hound.state === 'lunge') {
    hound.x += hound.dir * HOUND.lungeSpeed * dt;
    if (hound.stateClock > 0.34) {
      hound.state = 'recoil';
      hound.stateClock = 0;
    }
  } else if (hound.state === 'recoil') {
    hound.x -= facing * HOUND.speed * 0.5 * dt;
    if (hound.stateClock > 0.5) {
      hound.state = 'stalk';
      hound.stateClock = 0;
    }
  } else {
    hound.state = 'stalk';
    if (distance > 128) hound.x += facing * HOUND.speed * dt;
    else if (distance < 74) hound.x -= facing * HOUND.speed * 0.55 * dt;
    if (distance < 220 && hound.stateClock > 0.6) {
      hound.state = 'lunge';
      hound.stateClock = 0;
      hound.dir = facing;
    }
  }

  hound.dir = facing;
  hound.y = groundAt(hound.x);
  attackClock(hound, dt);

  if (distance < HOUND.biteRange && hound.biteClock <= 0 && hound.state !== 'shy') {
    hound.biteClock = 1.05;
    hound.state = 'recoil';
    hound.stateClock = 0;
    return { bite: SURVIVAL.houndBite, hound };
  }
  return null;
}

function attackClock(hound, dt) {
  hound.growl += dt;
}

/** A spear thrust or a torch swing lands on every hound inside the arc ahead of the player.
 * Returns the hits as {hound, damage} records so the caller can light the strike. */
export function strikeHounds(hounds, player, damage) {
  const hits = [];
  for (const hound of hounds) {
    if (hound.dead) continue;
    const dx = hound.x - player.x;
    if (Math.sign(dx) !== player.facing && Math.abs(dx) > 20) continue;
    if (Math.abs(dx) > 96) continue;
    if (Math.abs(hound.y - player.y) > 70) continue;
    hound.hp -= damage;
    hound.hurtClock = 0.34;
    hound.state = 'recoil';
    hound.stateClock = 0;
    hound.x += player.facing * 16;
    if (hound.hp <= 0) hound.dead = true;
    hits.push({ hound, damage });
  }
  return hits;
}

/** Fire keeps them off: the nearest burning campfire, or null when none is lit. */
export function nearestLitFire(structures, x) {
  let best = null;
  let bestDistance = Infinity;
  for (const structure of structures) {
    if (structure.kind !== 'campfire' || structure.fuel <= 0) continue;
    const distance = Math.abs(structure.x - x);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = structure.x;
    }
  }
  return best;
}

let heronSerial = 0;

/** A moor heron: tall, grey and patient, wading the shallows for eels and small fish. */
export function makeHeron(x) {
  heronSerial += 1;
  return {
    id: heronSerial,
    x,
    y: groundAt(x),
    dir: heronSerial % 2 === 0 ? -1 : 1,
    state: 'wade',
    stateClock: heronSerial * 1.3,
    bob: heronSerial * 1.7,
    wing: 0,
  };
}

/** Herons keep their distance: they lift off when a walker comes close, and settle again later. */
export function stepHerons(herons, player, dt) {
  for (const heron of herons) {
    heron.stateClock += dt;
    const gap = Math.abs(heron.x - player.x);
    if (heron.state !== 'flee' && gap < 158) {
      heron.state = 'flee';
      heron.dir = heron.x === player.x ? 1 : Math.sign(heron.x - player.x);
      heron.stateClock = 0;
    }
    if (heron.state === 'flee') {
      heron.x += heron.dir * 96 * dt;
      heron.wing = Math.min(1, heron.wing + dt * 2.6);
      if (heron.stateClock > 3.4 && gap > 300) {
        heron.state = 'wade';
        heron.stateClock = 0;
      }
    } else {
      heron.wing = Math.max(0, heron.wing - dt * 1.4);
      // A slow wade along the shallows, a step or two a second.
      heron.x += Math.sin(heron.stateClock * 0.4 + heron.bob) * 2.4 * dt;
    }
    heron.x = Math.max(80, Math.min(2520, heron.x));
    heron.y = groundAt(heron.x);
  }
}
