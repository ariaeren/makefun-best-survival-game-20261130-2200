// Embermere, as one object: the world, the body, the satchel, the workshop, the hounds and the
// clock. It takes input, steps the moor forward, and paints it. Scenes (scenes/shots.js) drive the
// same object with scripted input, so a screenshot is the game's own frame, not a mock-up.

import { DAY_SECONDS, HOUND, PLAYER, SURVIVAL, VIEW, WATERLINE, WORLD_WIDTH } from './config.js';
import { clamp, eatFood, feedBody, makePlayer, restUnderRoof, stepPlayer, strikeProfile, takeBite } from './survival/player.js';
import { addItem, heldItem, itemCount, makeInventory, removeItem } from './survival/inventory.js';
import { groundAt, harvestNode, nodeKind, regrowNodes, scatterGatheringNodes } from './world/terrain.js';
import { darknessAt, isNight, phaseName, wrap01 } from './world/daynight.js';
import { squallAt } from './world/weather.js';
import { makeHeron, makeHound, nearestLitFire, spawnNightPack, stepHerons, stepHound, strikeHounds } from './world/creatures.js';
import { canCraft, recipeById } from './craft/recipes.js';
import { breakFenceOnLunge, feedFire, fireLevel, nearestOfKind, placeStructure, updateStructures } from './craft/building.js';
import { drawCrows, drawHorizonMist, drawSky } from './render/sky.js';
import { drawDrownedPost, drawForeground, drawGatheringNodes, drawGround, drawGroundMist, drawRidges, drawRidgeTrees } from './render/landscape.js';
import { drawSquall } from './render/weather.js';
import { drawCampfire, drawFence, drawHeron, drawHound, drawHoundNightGlow, drawLeanTo, drawPlayer, drawPlayerNightRim, drawWorldHint } from './render/actors.js';

/** The one line the moor says before the player has done anything: the night, and what it costs. */
const OPENING = 'Night falls in three minutes — cut reeds, raise a shelter, keep a fire.';

export class Game {
  constructor(seed = 1, options = {}) {
    this.seed = seed;
    this.reset(options);
  }

  reset(options = {}) {
    this.day = options.day ?? 1;
    this.timeOfDay = options.timeOfDay ?? 0.2;
    this.elapsed = 0;
    this.player = makePlayer(options.playerX ?? 520);
    this.bag = makeInventory(options.items ?? []);
    this.structures = [];
    this.hounds = [];
    this.herons = [makeHeron(700 + (this.seed % 5) * 24), makeHeron(986)];
    this.nodes = scatterGatheringNodes(this.seed);
    this.camera = { x: clamp(this.player.x - 470, 0, WORLD_WIDTH - VIEW.width) };
    this.craftingOpen = false;
    // A fresh run opens with the goal on screen; scenes and restarts bring their own line.
    this.toast = options.toast ?? (options.day === undefined && options.timeOfDay === undefined ? OPENING : '');
    this.dead = false;
    this.houndClock = 0;
    this.hintFor = null;
    this.promptText = '';
    this.seconds = 0;
    this.events = [];
    this.showHint = true;
    this.squall = squallAt(this.day, this.timeOfDay);
    this.floaters = [];
    this.sparks = [];
    this.flashes = [];
  }

  /** One frame of the moor. `input` may be the keyboard adapter or a scene's scripted stand-in. */
  update(dt, input) {
    this.seconds += dt;
    this.elapsed += dt;
    const step = Math.min(dt, 0.05);
    if (this.dead) {
      // The end screen says it better; a stale hint line would sit across it.
      this.toast = '';
      if (input.consume('restart')) this.reset({ day: this.day, timeOfDay: 0.16 });
      return;
    }

    const move = input.move();
    const jump = input.consume('jump');
    stepPlayer(this.player, move, jump, step);
    feedBody(this.player, step);
    this.player.spearOut = itemCount(this.bag, 'spear') > 0;

    if (this.player.hunger <= 0) this.toast = 'Hunger gnaws at you — eat something.';

    if (input.consume('gather')) this.doContextAction();
    if (input.consume('craft')) this.craftingOpen = !this.craftingOpen;
    if (input.consume('place')) this.raiseHeldBuild();
    for (let index = 0; index < 8; index += 1) {
      if (input.consume(`slot${index + 1}`)) this.selectSlot(index);
    }
    if (input.consumeSwing()) this.swing();

    this.stepTime(step);
    regrowNodes(this.nodes, step);
    updateStructures(this.structures, step);
    stepHerons(this.herons, this.player, step);
    this.stepHounds(step);
    this.stepCamera(step);
    if (this.player.health <= 0) this.dead = true;

    this.stepEffects(step);
    this.promptText = this.contextPrompt();
    this.hintFor = this.nearestNode();
  }

  stepTime(dt) {
    const before = this.timeOfDay;
    this.timeOfDay = wrap01(this.timeOfDay + dt / DAY_SECONDS);
    if (this.timeOfDay < before) this.day += 1;
    this.squall = squallAt(this.day, this.timeOfDay);

    const night = isNight(this.timeOfDay);
    if (night) {
      this.houndClock += dt;
      if (this.houndClock > 9) {
        this.houndClock = 0;
        const pack = spawnNightPack(this.timeOfDay, this.hounds, this.player.x);
        if (pack.length > 0) {
          this.hounds.push(...pack);
          this.toast = 'Something is walking the reeds.';
        }
      }
    } else {
      this.houndClock = 0;
      const remaining = this.hounds.filter((hound) => !hound.dead);
      if (remaining.length > 0 && !this.fleeing) {
        this.fleeing = true;
        this.toast = 'Daylight: the hounds slip back into the reeds.';
      }
      if (this.fleeing) {
        for (const hound of remaining) hound.x += (hound.x < this.player.x ? -1 : 1) * HOUND.speed * 1.4 * dt;
        this.hounds = this.hounds.filter((hound) => Math.abs(hound.x - this.player.x) < 900);
      }
    }
    if (!night) this.fleeing = false;
  }

  stepHounds(dt) {
    const fireX = nearestLitFire(this.structures, this.player.x);
    for (const hound of this.hounds) {
      if (hound.dead) continue;
      const bite = stepHound(hound, this.player, fireX, dt);
      if (hound.state === 'lunge') {
        const fence = breakFenceOnLunge(this.structures, hound.x, this.player.x);
        if (fence !== null) {
          hound.state = 'recoil';
          hound.stateClock = 0;
          hound.x -= hound.dir * 22;
          this.toast = fence === 'broken' ? 'A stake fence splinters.' : 'A lunge breaks on the stakes.';
          continue;
        }
      }
      if (bite !== null) {
        this.events.push('bite');
        const wasDead = takeBite(this.player, bite.bite);
        if (wasDead) this.dead = true;
        this.toast = wasDead ? 'The hounds take their due.' : `A hound bites — ${Math.round(this.player.health)} health left.`;
      }
    }
    this.hounds = this.hounds.filter((hound) => !hound.dead || hound.hurtClock > 0);
  }

  stepCamera(dt) {
    const wanted = clamp(this.player.x - 470 + this.player.facing * 30, 0, WORLD_WIDTH - VIEW.width);
    this.camera.x += (wanted - this.camera.x) * Math.min(1, dt * 4.2);
  }

  nearestNode() {
    let best = null;
    let bestDistance = Infinity;
    for (const node of this.nodes) {
      if (node.taken > 0) continue;
      const distance = Math.abs(node.x - this.player.x);
      if (distance > nodeKind(node.kind).reach + 14) continue;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = node;
      }
    }
    return best;
  }

  contextPrompt() {
    if (this.dead) return 'R · rise again at the last camp';
    const fire = nearestOfKind(this.structures, 'campfire', this.player.x);
    if (fire !== null && Math.abs(fire.x - this.player.x) < 76 && itemCount(this.bag, 'wood') > 0) {
      return `E · FEED THE FIRE (${itemCount(this.bag, 'wood')} deadwood)`;
    }
    const shelter = nearestOfKind(this.structures, 'leanto', this.player.x);
    if (shelter !== null && Math.abs(shelter.x - this.player.x) < 86) return 'E · REST UNDER THE LEAN-TO';
    const node = this.nearestNode();
    if (node !== null) return `E · GATHER ${nodeKind(node.kind).label.toUpperCase()}`;
    const held = heldItem(this.bag);
    const buildable = ['campfire', 'leanto', 'fence'];
    // Raising now looks through the satchel, so the prompt names a build that F can really raise.
    const build = held !== null && buildable.includes(held.item)
      ? held.item
      : this.bag.slots.find((slot) => slot !== null && buildable.includes(slot.item))?.item;
    if (build !== undefined) {
      return `F · RAISE ${build === 'leanto' ? 'LEAN-TO' : build.toUpperCase()}`;
    }
    return '';
  }

  doContextAction() {
    const fire = nearestOfKind(this.structures, 'campfire', this.player.x);
    if (fire !== null && Math.abs(fire.x - this.player.x) < 76) {
      if (itemCount(this.bag, 'wood') <= 0) {
        this.toast = 'No deadwood to feed it.';
        return;
      }
      if (!removeItem(this.bag, 'wood', 1)) return;
      feedFire(this.structures, this.player.x);
      this.toast = 'The fire takes the wood and stands up tall.';
      this.events.push('fire');
      return;
    }
    const shelter = nearestOfKind(this.structures, 'leanto', this.player.x);
    if (shelter !== null && Math.abs(shelter.x - this.player.x) < 86) {
      this.restUntilDawn();
      return;
    }
    const node = this.nearestNode();
    if (node === null) return;
    const yieldOf = harvestNode(node, this.player.x);
    if (yieldOf === null) return;
    if (!addItem(this.bag, yieldOf.item, yieldOf.count)) {
      this.toast = 'The satchel is full.';
      return;
    }
    node.taken = 0.0001;
    this.events.push('gather');
    const kind = nodeKind(node.kind);
    const haul = `+${yieldOf.count} ${yieldOf.count === 1 ? kind.one : kind.label}`;
    this.toast = haul;
    this.spawnPickupFx(node.x, node.y, haul.toUpperCase());
  }

  /** A gather reads at once: the haul lifts off the plant on a few pale motes. */
  spawnPickupFx(x, y, text) {
    this.floaters.push({ x, y: y - 50, text, clock: 0, life: 1.2, color: '#ffecc0', size: 20, rise: 34 });
    for (let index = 0; index < 7; index += 1) {
      const spread = index / 6 - 0.5;
      this.sparks.push({
        x: x + spread * 10,
        y: y - 26 + spread * 10,
        vx: spread * 30,
        vy: -58 - (index % 3) * 16,
        clock: 0,
        life: 0.42 + (index % 4) * 0.06,
        color: index % 2 === 0 ? '#ffe4ab' : '#f3c775',
        radius: 1.5,
      });
    }
  }

  restUntilDawn() {
    restUnderRoof(this.player);
    this.day += 1;
    this.timeOfDay = 0.13;
    this.hounds = [];
    this.toast = 'You sleep under the reeds. First light, and the fire is embers.';
  }

  swing() {
    this.events.push('swing');
    const profile = this.profileOfSwing();
    const hits = strikeHounds(this.hounds, this.player, profile.damage);
    for (const hit of hits) this.spawnHitFx(hit.hound, hit.damage);
    if (hits.length > 0) {
      const down = this.hounds.filter((hound) => hound.dead).length;
      this.toast = profile.kind === 'spear' ? 'The spear takes a hound.' : 'You beat it back.';
      if (down > 0) this.toast = 'A hound goes down.';
    }
    return { profile, hits };
  }

  /** A strike reads at once: a hit number over the animal and a spray of embers off the spear. */
  spawnHitFx(hound, damage) {
    const dir = this.player.facing;
    this.floaters.push({
      x: hound.x + dir * 6,
      y: hound.y - 84,
      text: `-${Math.round(damage)}`,
      clock: 0,
      life: 0.95,
      color: '#ffe0b0',
      size: 21,
      rise: 30,
    });
    this.flashes.push({ x: hound.x + dir * 16, y: hound.y - 38, clock: 0, life: 0.24 });
    for (let index = 0; index < 12; index += 1) {
      const spread = index / 11 - 0.5;
      this.sparks.push({
        x: hound.x + dir * 10,
        y: hound.y - 40 + spread * 12,
        vx: dir * (26 + (index % 4) * 24),
        vy: -78 + spread * 96,
        clock: 0,
        life: 0.3 + (index % 5) * 0.035,
        color: index % 3 === 0 ? '#fff2d4' : '#ffc47e',
      });
    }
  }

  stepEffects(dt) {
    for (const floater of this.floaters) floater.clock += dt;
    this.floaters = this.floaters.filter((floater) => floater.clock < floater.life);
    for (const spark of this.sparks) spark.clock += dt;
    this.sparks = this.sparks.filter((spark) => spark.clock < spark.life);
    for (const flash of this.flashes) flash.clock += dt;
    this.flashes = this.flashes.filter((flash) => flash.clock < flash.life);
  }

  drawEffects(ctx) {
    const cam = this.camera.x;
    ctx.save();
    ctx.textAlign = 'center';
    for (const floater of this.floaters) {
      const t = floater.clock / floater.life;
      const x = floater.x - cam;
      const y = floater.y - floater.clock * (floater.rise ?? 26);
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      ctx.font = `700 ${floater.size ?? 15}px "Liberation Sans", sans-serif`;
      // A dark halo first: the haul and the hit still read over a pale noon sky or a lit fire.
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(8, 9, 7, 0.78)';
      ctx.lineWidth = Math.max(2.2, (floater.size ?? 15) * 0.2);
      ctx.strokeText(floater.text, x, y);
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, x, y);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const flash of this.flashes) {
      const t = flash.clock / flash.life;
      const x = flash.x - cam;
      const radius = 20 + t * 12;
      const burst = ctx.createRadialGradient(x, flash.y, 1, x, flash.y, radius);
      burst.addColorStop(0, `rgba(255, 246, 220, ${(0.78 * (1 - t)).toFixed(3)})`);
      burst.addColorStop(0.38, `rgba(255, 196, 122, ${(0.34 * (1 - t)).toFixed(3)})`);
      burst.addColorStop(1, 'rgba(255, 146, 58, 0)');
      ctx.fillStyle = burst;
      ctx.beginPath();
      ctx.arc(x, flash.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const spark of this.sparks) {
      const t = spark.clock / spark.life;
      const x = spark.x - cam + spark.vx * spark.clock;
      const y = spark.y + spark.vy * spark.clock + 260 * spark.clock * spark.clock;
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.95);
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(x, y, (spark.radius ?? 1.8) * (1 - t) + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  profileOfSwing() {
    this.player.attackClock = PLAYER.attackSeconds;
    this.player.attackCooldown = PLAYER.attackCooldown;
    return strikeProfile(this.player, this.bag);
  }

  selectSlot(index) {
    this.bag.selected = index;
    const held = heldItem(this.bag);
    if (held === null) return;
    if (held.item === 'berry' || held.item === 'cap' || held.item === 'ration') {
      const line = eatFood(this.player, this.bag, held.item);
      if (line !== null) {
        this.toast = line;
        this.bag.selected = 0;
      }
    } else if (held.item === 'torch') {
      this.player.torchLit = !this.player.torchLit;
      this.toast = this.player.torchLit ? 'The torch catches. The dark steps back.' : 'You smother the torch.';
    }
  }

  raiseHeldBuild() {
    const buildable = ['campfire', 'leanto', 'fence'];
    let held = heldItem(this.bag);
    if (held === null || !buildable.includes(held.item)) {
      // Crafting drops the thing into the first free slot, not the picked one. Raising therefore
      // looks through the satchel for a build before it tells the player they have nothing.
      const index = this.bag.slots.findIndex((slot) => slot !== null && buildable.includes(slot.item));
      if (index === -1) {
        this.toast = 'Nothing to raise: craft a campfire, a fence or a lean-to.';
        return;
      }
      this.bag.selected = index;
      held = this.bag.slots[index];
    }
    const built = placeStructure(this.bag, this.structures, held.item, this.player.x, this.player.facing);
    if (built === null) {
      this.toast = 'Too close to the last thing you built.';
      return;
    }
    this.toast = built.kind === 'campfire' ? 'Fire in the reeds: the night has a wall now.' : 'Raised and lashed tight.';
    this.bag.selected = 0;
  }

  craft(recipeId) {
    const recipe = recipeById(recipeId);
    if (recipe === null) return false;
    if (!canCraft(recipe, this.bag)) {
      this.toast = `Not enough for a ${recipe.name.toLowerCase()}.`;
      return false;
    }
    this.events.push('craft');
    for (const [item, need] of Object.entries(recipe.costs)) removeItem(this.bag, item, need);
    addItem(this.bag, recipe.makes, recipe.count);
    this.toast = `Made: ${recipe.name}.`;
    return true;
  }

  /** Everything the HUD needs, in one object. */
  hudState() {
    const threatNear = this.hounds.some((hound) => !hound.dead && Math.abs(hound.x - this.player.x) < 540);
    const fire = nearestOfKind(this.structures, 'campfire', this.player.x);
    return {
      player: this.player,
      bag: this.bag,
      timeOfDay: this.timeOfDay,
      day: this.day,
      threatNear,
      fireLevel: fire === null ? null : fireLevel(fire),
      promptText: this.promptText,
      craftingOpen: this.craftingOpen,
      toastText: this.toast,
      dt: 0.016,
    };
  }

  draw(ctx) {
    const t = wrap01(this.timeOfDay);
    const light = 1 - darknessAt(t);
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    const palette = drawSky(ctx, t, this.seconds);
    drawCrows(ctx, this.seconds, t);
    drawHorizonMist(ctx, t, this.seconds);
    drawRidges(ctx, t);
    drawRidgeTrees(ctx, t);
    // A squall greys the light: the sky loses a little of its colour before the ground is laid in.
    if (this.squall > 0.01) {
      const veil = ctx.createLinearGradient(0, 0, 0, 332);
      veil.addColorStop(0, `rgba(74, 86, 104, ${(0.09 * this.squall).toFixed(3)})`);
      veil.addColorStop(1, `rgba(74, 86, 104, ${(0.02 * this.squall).toFixed(3)})`);
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, VIEW.width, 332);
    }
    drawGround(ctx, this.camera, t, this.seconds, palette);
    drawGatheringNodes(ctx, this.nodes, this.camera, t, this.seconds);
    drawDrownedPost(ctx, this.camera, t, this.seconds);
    for (const heron of this.herons) drawHeron(ctx, heron, this.camera, this.seconds);

    const fires = this.structures.filter((structure) => structure.kind === 'campfire');
    for (const structure of this.structures) {
      if (structure.kind === 'leanto') drawLeanTo(ctx, structure, this.camera, this.seconds);
      else if (structure.kind === 'fence') drawFence(ctx, structure, this.camera);
    }
    for (const fire of fires) drawCampfire(ctx, fire, this.camera, this.seconds, fire.fuel > 0);

    const nightNow = darknessAt(t) > 0.42;
    if (!nightNow) {
      for (const hound of this.hounds) drawHound(ctx, hound, this.camera, this.seconds);
    }
    const warm = this.nearestWarmLight();
    const rimSide = warm === null ? 0 : Math.sign(warm - this.player.x) || 0;
    drawPlayer(ctx, this.player, this.camera, this.seconds, rimSide);

    const node = this.nearestNode();
    if (node !== null && this.showHint && this.promptText.startsWith('E · GATHER')) {
      drawWorldHint(ctx, node.x, node.y, `E · ${nodeKind(node.kind).label.toUpperCase()}`,  this.camera, 0.85 * light + 0.15);
    }

    drawGroundMist(ctx, this.camera, t, this.seconds);
    drawForeground(ctx, this.camera, t, this.seconds);
    this.drawNightfall(ctx);
    if (nightNow) {
      const fireX = this.nearestWarmLight();
      // The pack is drawn over the wash, so at night it reads as a shape with a cold rim
      // and the fire's warmth on its flank, not as a hole in the world.
      for (const hound of this.hounds) drawHound(ctx, hound, this.camera, this.seconds, true);
      for (const hound of this.hounds) drawHoundNightGlow(ctx, hound, this.camera, this.seconds, fireX);
      drawPlayerNightRim(ctx, this.player, this.camera, this.seconds, rimSide);
    }
    this.drawEffects(ctx);
    drawSquall(ctx, this.squall, this.seconds);
    // A soft vignette settles the eye on the fire and the figure at the middle of the moor.
    const vignette = ctx.createRadialGradient(VIEW.width / 2, 236, 200, VIEW.width / 2, 236, 780);
    vignette.addColorStop(0, 'rgba(6, 8, 10, 0)');
    vignette.addColorStop(1, 'rgba(6, 8, 10, 0.3)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (this.dead) this.drawEndScreen(ctx);
  }

  /** Where the nearest burning fire stands, or null when none is lit. */
  nearestWarmLight() {
    let best = null;
    let bestDistance = Infinity;
    for (const structure of this.structures) {
      if (structure.kind !== 'campfire' || structure.fuel <= 0) continue;
      const distance = Math.abs(structure.x - this.player.x);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = structure.x;
      }
    }
    return best;
  }

  /** Darken the moor by the clock, then punch the lights back through: fire, torch and belt lamp. */
  drawNightfall(ctx) {
    const dark = darknessAt(this.timeOfDay);
    if (dark < 0.02) return;
    if (this.mask === undefined) {
      this.mask = document.createElement('canvas');
      this.mask.width = VIEW.width;
      this.mask.height = VIEW.height;
    }
    const mask = this.mask.getContext('2d');
    mask.clearRect(0, 0, VIEW.width, VIEW.height);
    mask.fillStyle = `rgba(7, 11, 22, ${dark.toFixed(3)})`;
    mask.fillRect(0, 0, VIEW.width, VIEW.height);
    mask.globalCompositeOperation = 'destination-out';
    const lights = [];
    for (const structure of this.structures) {
      if (structure.kind === 'campfire' && structure.fuel > 0) {
        lights.push({ x: structure.x - this.camera.x, y: structure.y - 26, r: 190 + Math.sin(this.seconds * 3) * 8, power: 0.95 });
      }
      if (structure.kind === 'leanto') {
        lights.push({ x: structure.x - this.camera.x - 6, y: structure.y - 48, r: 96, power: 0.5 });
      }
    }
    lights.push({ x: this.player.x - this.camera.x + 13 * this.player.facing, y: this.player.y - 24, r: 92, power: 0.62 });
    if (this.player.torchLit) {
      lights.push({ x: this.player.x - this.camera.x + 14 * this.player.facing, y: this.player.y - 68, r: 186, power: 0.95 });
    }
    for (const light of lights) {
      const glow = mask.createRadialGradient(light.x, light.y, 4, light.x, light.y, light.r);
      glow.addColorStop(0, `rgba(0,0,0,${light.power})`);
      glow.addColorStop(0.55, `rgba(0,0,0,${light.power * 0.5})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      mask.fillStyle = glow;
      mask.beginPath();
      mask.arc(light.x, light.y, light.r, 0, Math.PI * 2);
      mask.fill();
    }
    mask.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.mask, 0, 0);

    // A low moon-cool wash over everything, so night reads blue and not just dim.
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = `rgba(74, 104, 168, ${(dark * 0.45).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.width, WATERLINE + 20);
    ctx.restore();

    // The flames stay hot: drawn again over the night wash, so a lit fire is the brightest thing.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const structure of this.structures) {
      if (structure.kind !== 'campfire' || structure.fuel <= 0) continue;
      const fx = structure.x - this.camera.x;
      const fy = structure.y - 18;
      const heat = ctx.createRadialGradient(fx, fy, 2, fx, fy, 84);
      heat.addColorStop(0, 'rgba(255, 196, 116, 0.42)');
      heat.addColorStop(1, 'rgba(255, 132, 48, 0)');
      ctx.fillStyle = heat;
      ctx.beginPath();
      ctx.arc(fx, fy, 84, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.player.torchLit) {
      const tx = this.player.x - this.camera.x + 14 * this.player.facing;
      const ty = this.player.y - 78;
      const heat = ctx.createRadialGradient(tx, ty, 2, tx, ty, 60);
      heat.addColorStop(0, 'rgba(255, 198, 120, 0.5)');
      heat.addColorStop(1, 'rgba(255, 140, 60, 0)');
      ctx.fillStyle = heat;
      ctx.beginPath();
      ctx.arc(tx, ty, 60, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Fireflies over the water when the light is low.
    if (dark > 0.2) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let index = 0; index < 16; index += 1) {
        const seedX = (index * 197) % 1280;
        const x = seedX + Math.sin(this.seconds * 0.5 + index) * 40;
        const y = WATERLINE - 30 - ((index * 53) % 90) + Math.sin(this.seconds * 0.9 + index * 2) * 14;
        const alpha = (0.25 + 0.25 * Math.sin(this.seconds * 2 + index * 1.7)) * Math.min(1, dark * 1.6);
        ctx.fillStyle = `rgba(198, 236, 150, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawEndScreen(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 8, 10, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6d9bc';
    ctx.font = '30px "Bitstream Charter", "Liberation Serif", serif';
    ctx.fillText('The moor keeps its lamplighter', VIEW.width / 2, 196);
    ctx.font = '13px "Liberation Sans", sans-serif';
    ctx.fillStyle = 'rgba(230, 217, 188, 0.75)';
    ctx.fillText('Every night takes something. Press R to rise at the last camp.', VIEW.width / 2, 228);
    ctx.restore();
  }
}

export function describeMoor(game) {
  return {
    phase: phaseName(game.timeOfDay),
    day: game.day,
    hunger: Math.round(game.player.hunger),
    health: Math.round(game.player.health),
    hounds: game.hounds.filter((hound) => !hound.dead).length,
    built: game.structures.map((structure) => structure.kind),
    x: Math.round(game.player.x),
    ground: Math.round(groundAt(game.player.x)),
    survival: SURVIVAL,
  };
}
