// The HUD: three readouts (the body's health and hunger, and the campfire's remaining burn), a dial
// for the sun and moon, the satchel's eight slots with hand-drawn icons, and the workshop's recipe
// list. DOM on top of the canvas so the numbers stay crisp at any window size, in the same
// earth-and-lamp colours as the moor.

import { ITEM_KINDS } from '../config.js';
import { phaseName, wrap01 } from '../world/daynight.js';
import { canCraft, costLine, RECIPES } from '../craft/recipes.js';
import { SLOT_COUNT } from '../survival/inventory.js';

export function createHud(root) {
  const healthFill = root.querySelector('#health-fill');
  const hungerFill = root.querySelector('#hunger-fill');
  const healthValue = root.querySelector('#health-value');
  const hungerValue = root.querySelector('#hunger-value');
  const fireRow = root.querySelector('#fire-vital');
  const fireFill = root.querySelector('#fire-fill');
  const fireValue = root.querySelector('#fire-value');
  const clockLabel = root.querySelector('#clock-label');
  const sunMark = root.querySelector('#sun-mark');
  const moonMark = root.querySelector('#moon-mark');
  const clockHand = root.querySelector('#clock-hand');
  const inventory = root.querySelector('#inventory');
  const recipeList = root.querySelector('#recipe-list');
  const prompt = root.querySelector('#prompt');
  const toast = root.querySelector('#toast');
  const threat = root.querySelector('#threat-warning');
  const craftingPanel = root.querySelector('#crafting-panel');

  const slots = [];
  for (let index = 0; index < SLOT_COUNT; index += 1) {
    const cell = document.createElement('li');
    cell.className = 'slot';
    const canvas = document.createElement('canvas');
    canvas.width = 88;
    canvas.height = 88;
    const key = document.createElement('em');
    const count = document.createElement('b');
    cell.append(canvas, key, count);
    inventory.append(cell);
    slots.push({ cell, canvas, key, count, drawn: null, ctx: canvas.getContext('2d') });
  }

  const recipes = [];
  for (const recipe of RECIPES) {
    const row = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = recipe.name;
    const cost = document.createElement('i');
    cost.textContent = costLine(recipe);
    row.append(name, cost);
    recipeList.append(row);
    recipes.push({ recipe, row });
  }

  let toastClock = 0;

  /** Push the game's state into the DOM: bars, dial, slots, recipes and the two hint lines. */
  function sync(state) {
    const { player, bag, timeOfDay, day, threatNear, fireLevel, promptText, craftingOpen, dt } = state;
    healthFill.style.width = `${Math.max(0, Math.min(100, player.health))}%`;
    hungerFill.style.width = `${Math.max(0, Math.min(100, player.hunger))}%`;
    healthValue.textContent = String(Math.round(player.health));
    hungerValue.textContent = String(Math.round(player.hunger));
    // The fire's own bar: only a fire you have a fire to keep. Hidden until one stands.
    if (typeof fireLevel === 'number') {
      const burn = Math.round(Math.max(0, Math.min(1, fireLevel)) * 100);
      fireRow.hidden = false;
      fireFill.style.width = `${burn}%`;
      fireValue.textContent = String(burn);
    } else {
      fireRow.hidden = true;
    }

    const t = wrap01(timeOfDay);
    const span = 132;
    sunMark.style.left = `${6 + t * span}px`;
    sunMark.style.top = `${10 - Math.sin(t * Math.PI) * 8}px`;
    sunMark.style.opacity = t > 0.03 && t < 0.67 ? '1' : '0.18';
    moonMark.style.left = `${6 + span - t * span}px`;
    moonMark.style.top = `${12 - Math.sin((1 - t) * Math.PI) * 8}px`;
    moonMark.style.opacity = t > 0.62 || t < 0.05 ? '1' : '0.18';
    clockHand.style.transform = `rotate(${-84 + t * 168}deg)`;
    clockLabel.textContent = `${phaseName(t)} · DAY ${day}`;

    for (let index = 0; index < slots.length; index += 1) {
      const slot = slots[index];
      const held = bag.slots[index];
      slot.cell.classList.toggle('selected', bag.selected === index);
      slot.key.textContent = String(index + 1);
      if (held === null) {
        slot.count.textContent = '';
        if (slot.drawn !== 'empty') {
          slot.ctx.clearRect(0, 0, 88, 88);
          slot.drawn = 'empty';
        }
        continue;
      }
      slot.count.textContent = held.count > 1 ? String(held.count) : '';
      if (slot.drawn !== held.item) {
        slot.ctx.clearRect(0, 0, 88, 88);
        const icon = ICONS[held.item] ?? drawUnknownIcon;
        icon(slot.ctx, 88);
        slot.drawn = held.item;
      }
    }

    for (const entry of recipes) {
      entry.row.classList.toggle('ready', canCraft(entry.recipe, bag));
    }

    prompt.textContent = promptText ?? '';
    prompt.style.opacity = promptText ? '1' : '0';
    threat.style.opacity = threatNear ? '1' : '0';
    craftingPanel.style.display = craftingOpen ? 'block' : 'none';

    if (state.toastText) {
      toast.textContent = state.toastText;
      toast.style.opacity = '1';
      toastClock = 2.6;
    } else if (toastClock > 0) {
      toastClock -= dt ?? 0.016;
      if (toastClock <= 0) toast.style.opacity = '0';
    }
  }

  return { sync };
}

function drawReedIcon(ctx, size) {
  ctx.lineCap = 'round';
  for (let index = 0; index < 3; index += 1) {
    ctx.strokeStyle = index === 1 ? '#cbbe82' : '#a3924f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(30 + index * 14, 78);
    ctx.quadraticCurveTo(30 + index * 14 + 4, 44, 34 + index * 13, 14 + index * 7);
    ctx.stroke();
    ctx.fillStyle = '#7c5a34';
    ctx.beginPath();
    ctx.ellipse(34 + index * 13, 14 + index * 7, 5, 11, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWoodIcon(ctx, size) {
  ctx.strokeStyle = '#8a6844';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20, 62);
  ctx.lineTo(66, 30);
  ctx.stroke();
  ctx.strokeStyle = '#6a4c2e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(26, 34);
  ctx.lineTo(56, 62);
  ctx.stroke();
  ctx.fillStyle = '#c6a678';
  ctx.beginPath();
  ctx.arc(66, 30, 5.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlintIcon(ctx, size) {
  ctx.fillStyle = '#7c8792';
  ctx.beginPath();
  ctx.moveTo(18, 66);
  ctx.lineTo(30, 24);
  ctx.lineTo(52, 18);
  ctx.lineTo(68, 42);
  ctx.lineTo(50, 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#cfd8de';
  ctx.beginPath();
  ctx.moveTo(30, 24);
  ctx.lineTo(52, 18);
  ctx.lineTo(40, 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 246, 250, 0.55)';
  ctx.beginPath();
  ctx.moveTo(52, 18);
  ctx.lineTo(68, 42);
  ctx.lineTo(50, 40);
  ctx.closePath();
  ctx.fill();
}

function drawBerryIcon(ctx, size) {
  ctx.strokeStyle = '#4f6338';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(44, 40);
  ctx.lineTo(40, 16);
  ctx.stroke();
  for (const berry of [[34, 54, 10], [54, 52, 9], [44, 68, 8.5], [24, 38, 6.5], [62, 34, 6]]) {
    ctx.fillStyle = berry[2] > 8 ? '#a63d51' : '#7d3242';
    ctx.beginPath();
    ctx.arc(berry[0], berry[1], berry[2], 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 180, 170, 0.6)';
    ctx.beginPath();
    ctx.arc(berry[0] - berry[2] * 0.3, berry[1] - berry[2] * 0.35, berry[2] * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCapIcon(ctx, size) {
  ctx.strokeStyle = '#d8c8a4';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(44, 74);
  ctx.lineTo(44, 46);
  ctx.stroke();
  ctx.fillStyle = '#ce6c30';
  ctx.beginPath();
  ctx.ellipse(44, 44, 26, 18, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0a865';
  ctx.beginPath();
  ctx.ellipse(36, 38, 9, 5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 214, 160, 0.5)';
  ctx.beginPath();
  ctx.ellipse(44, 44, 26, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpearIcon(ctx, size) {
  ctx.strokeStyle = '#8c6b41';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, 74);
  ctx.lineTo(62, 20);
  ctx.stroke();
  ctx.fillStyle = '#cbd6dc';
  ctx.beginPath();
  ctx.moveTo(60, 12);
  ctx.lineTo(78, 18);
  ctx.lineTo(64, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9aa8b0';
  ctx.beginPath();
  ctx.moveTo(61, 14);
  ctx.lineTo(75, 18.6);
  ctx.lineTo(64, 25);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b39a6b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 34);
  ctx.lineTo(52, 40);
  ctx.stroke();
}

function drawTorchIcon(ctx, size) {
  ctx.strokeStyle = '#8c6b41';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(32, 76);
  ctx.lineTo(48, 36);
  ctx.stroke();
  const flame = ctx.createLinearGradient(40, 14, 40, 40);
  flame.addColorStop(0, '#ffe6a2');
  flame.addColorStop(1, '#ff9a44');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(44, 10);
  ctx.quadraticCurveTo(64, 26, 50, 38);
  ctx.quadraticCurveTo(36, 34, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.moveTo(45, 20);
  ctx.quadraticCurveTo(54, 28, 48, 34);
  ctx.quadraticCurveTo(41, 30, 45, 20);
  ctx.fill();
}

function drawRationIcon(ctx, size) {
  ctx.fillStyle = '#8c6b41';
  ctx.beginPath();
  ctx.roundRect(20, 30, 48, 34, 6);
  ctx.fill();
  ctx.strokeStyle = '#c9a97a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(20, 44);
  ctx.lineTo(68, 44);
  ctx.stroke();
  ctx.fillStyle = '#5f4a2e';
  ctx.beginPath();
  ctx.roundRect(38, 20, 12, 12, 3);
  ctx.fill();
  ctx.fillStyle = '#d8b98a';
  ctx.beginPath();
  ctx.arc(44, 51, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCampfireIcon(ctx, size) {
  ctx.strokeStyle = '#6a4c2e';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(20, 70);
  ctx.lineTo(66, 62);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(22, 60);
  ctx.lineTo(64, 72);
  ctx.stroke();
  ctx.fillStyle = '#6d7472';
  for (const stone of [[18, 72], [34, 76], [50, 77], [68, 71]]) {
    ctx.beginPath();
    ctx.ellipse(stone[0], stone[1], 7, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff9440';
  ctx.beginPath();
  ctx.moveTo(44, 12);
  ctx.quadraticCurveTo(64, 40, 50, 56);
  ctx.quadraticCurveTo(34, 51, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe7a8';
  ctx.beginPath();
  ctx.moveTo(45, 30);
  ctx.quadraticCurveTo(56, 44, 48, 52);
  ctx.quadraticCurveTo(38, 46, 45, 30);
  ctx.fill();
}

function drawLeanToIcon(ctx, size) {
  ctx.fillStyle = '#8a7748';
  ctx.beginPath();
  ctx.moveTo(14, 40);
  ctx.lineTo(70, 24);
  ctx.lineTo(64, 70);
  ctx.lineTo(30, 70);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5e4a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, 40);
  ctx.lineTo(70, 24);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(60, 48, 28, 0.6)';
  ctx.lineWidth = 2;
  for (let index = 0; index < 4; index += 1) {
    ctx.beginPath();
    ctx.moveTo(22 + index * 12, 36 - index * 3);
    ctx.lineTo(30 + index * 12, 70);
    ctx.stroke();
  }
  ctx.fillStyle = '#4d3c22';
  ctx.beginPath();
  ctx.moveTo(30, 70);
  ctx.lineTo(64, 70);
  ctx.lineTo(44, 52);
  ctx.closePath();
  ctx.fill();
}

function drawFenceIcon(ctx, size) {
  for (let index = 0; index < 3; index += 1) {
    const x = 24 + index * 20;
    ctx.fillStyle = index === 1 ? '#6b5233' : '#5b452b';
    ctx.beginPath();
    ctx.moveTo(x - 6, 72);
    ctx.lineTo(x - 4, 20);
    ctx.lineTo(x, 12);
    ctx.lineTo(x + 4, 20);
    ctx.lineTo(x + 6, 72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#7d6038';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(14, 40);
  ctx.lineTo(76, 34);
  ctx.stroke();
}

function drawUnknownIcon(ctx) {
  ctx.fillStyle = '#8d8a76';
  ctx.beginPath();
  ctx.arc(44, 44, 18, 0, Math.PI * 2);
  ctx.fill();
}

export function itemTint(item) {
  return ITEM_KINDS[item]?.tint ?? '#a9a08d';
}

// Which drawing makes each item's icon in the satchel.
const ICONS = {
  reed: drawReedIcon,
  wood: drawWoodIcon,
  flint: drawFlintIcon,
  berry: drawBerryIcon,
  cap: drawCapIcon,
  spear: drawSpearIcon,
  torch: drawTorchIcon,
  ration: drawRationIcon,
  campfire: drawCampfireIcon,
  leanto: drawLeanToIcon,
  fence: drawFenceIcon,
};
