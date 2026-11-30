// The moor's body, drawn back to front: three ridge lines that fade with distance, the peat floor
// rising and sinking across the frame, shallow pools that hold the sky, and every reed bed, bush,
// outcrop and fallen bough the lamplighter can gather from.

import { HORIZON, MOOR, VIEW, WATERLINE } from '../config.js';
import { daylightAt, moonPlace, sunPlace, wrap01 } from '../world/daynight.js';
import { moorHeightAt, nodeIsBare, seededRandom } from '../world/terrain.js';

export function drawRidges(ctx, timeOfDay) {
  const light = daylightAt(timeOfDay);
  const layers = [
    { baseline: HORIZON + 8, amp: 24, period: 0.0022, phase: 1.1, color: MOOR.farRidge, alpha: 0.5 },
    { baseline: HORIZON + 26, amp: 18, period: 0.0034, phase: 3.4, color: MOOR.midRidge, alpha: 0.72 },
    { baseline: HORIZON + 44, amp: 12, period: 0.0051, phase: 0.2, color: MOOR.nearRidge, alpha: 0.95 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(-20, VIEW.height);
    for (let x = -20; x <= VIEW.width + 20; x += 12) {
      const y = layer.baseline - Math.sin(x * layer.period + layer.phase) * layer.amp - Math.sin(x * layer.period * 2.7) * 6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW.width + 20, VIEW.height);
    ctx.closePath();
    ctx.globalAlpha = layer.alpha;
    ctx.fillStyle = layer.color;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // A thin band of light on the horizon's shoulder, so the ridges read as distance.
  const ridgeGlow = ctx.createLinearGradient(0, HORIZON - 4, 0, HORIZON + 58);
  ridgeGlow.addColorStop(0, `rgba(255, 214, 170, ${(0.10 + (1 - light) * 0.05).toFixed(3)})`);
  ridgeGlow.addColorStop(1, 'rgba(255, 214, 170, 0)');
  ctx.fillStyle = ridgeGlow;
  ctx.fillRect(0, HORIZON - 4, VIEW.width, 62);
}

/** Dead trees stand on the second ridge: black strokes that give the horizon its weather. */
export function drawRidgeTrees(ctx, timeOfDay) {
  ctx.save();
  ctx.strokeStyle = 'rgba(9, 12, 16, 0.72)';
  ctx.lineCap = 'round';
  for (const tree of DEAD_TREES) {
    const x = ((tree.x - 60) % (VIEW.width + 160)) - 40;
    const baseY = HORIZON + 26 - 10 * tree.scale;
    ctx.lineWidth = 1.6 * tree.scale;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + tree.lean * 26, baseY - 24 * tree.scale, x + tree.lean * 42, baseY - 46 * tree.scale);
    ctx.stroke();
    for (let arm = 0; arm < tree.arms; arm += 1) {
      const at = baseY - (16 + arm * 11) * tree.scale;
      const reach = (10 - arm * 2.2) * tree.scale;
      ctx.lineWidth = 1.1 * tree.scale;
      ctx.beginPath();
      ctx.moveTo(x + tree.lean * 22, at);
      ctx.lineTo(x + tree.lean * 22 + reach * (arm % 2 === 0 ? 1 : -1), at - 8 * tree.scale);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawGround(ctx, camera, timeOfDay, seconds, sky) {
  const light = daylightAt(timeOfDay);
  const low = sky?.low ?? 'rgb(70, 78, 96)';
  const zenith = sky?.top ?? 'rgb(58, 74, 102)';
  const left = Math.floor(camera.x) - 40;
  const right = Math.ceil(camera.x + VIEW.width) + 40;
  const STEP = 4;

  // The peat floor: everything under the surface line, drawn once.
  ctx.beginPath();
  ctx.moveTo(left - camera.x, VIEW.height + 10);
  for (let x = left; x <= right; x += STEP) {
    ctx.lineTo(x - camera.x, Math.min(WATERLINE, moorHeightAt(x)));
  }
  ctx.lineTo(right - camera.x, VIEW.height + 10);
  ctx.closePath();
  const peat = ctx.createLinearGradient(0, 250, 0, VIEW.height);
  peat.addColorStop(0, blend('#2a3226', '#6b7647', light * 0.85));
  peat.addColorStop(0.34, blend('#1d231a', '#3d472c', light * 0.8));
  peat.addColorStop(0.72, blend('#141813', '#252c1d', light * 0.7));
  peat.addColorStop(1, blend('#0b0e0a', '#151a12', light * 0.6));
  ctx.fillStyle = peat;
  ctx.fill();

  // The pool: a lens of water held in the hollow, its surface on the waterline and its bed on
  // the peat below, so the bank shows at both ends and the sky lies on it.
  let wettest = 0;
  for (let x = left; x <= right; x += STEP) wettest = Math.max(wettest, moorHeightAt(x) - WATERLINE);
  if (wettest > 0) {
    ctx.save();
    ctx.beginPath();
    for (let x = left; x <= right; x += STEP) {
      const floor = moorHeightAt(x);
      if (floor <= WATERLINE + 0.5) continue;
      ctx.rect(x - camera.x, WATERLINE, STEP + 1, floor - WATERLINE + 4);
    }
    const water = ctx.createLinearGradient(0, WATERLINE, 0, WATERLINE + wettest + 8);
    water.addColorStop(0, blend('#20303c', zenith, 0.34 + light * 0.34));
    water.addColorStop(0.22, blend('#1a2733', low, 0.2 + light * 0.16));
    water.addColorStop(0.6, '#101a23');
    water.addColorStop(1, '#080e13');
    ctx.fillStyle = water;
    ctx.fill();
    ctx.clip();
    drawWaterShimmer(ctx, camera, timeOfDay, seconds, low);
    ctx.restore();

    // The wet line where water meets bank, and a slow ripple or two.
    ctx.strokeStyle = `rgba(${light > 0.5 ? '224, 238, 244' : '156, 190, 214'}, ${(0.2 + light * 0.22).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = left; x <= right; x += STEP) {
      const floor = moorHeightAt(x);
      if (floor <= WATERLINE) continue;
      ctx.moveTo(x - camera.x, WATERLINE);
      ctx.lineTo(x - camera.x + STEP, WATERLINE);
    }
    ctx.stroke();
    for (let index = 0; index < 9; index += 1) {
      const x = camera.x + 80 + index * 137 + Math.sin(seconds * 0.7 + index) * 12;
      const floor = moorHeightAt(x);
      if (floor <= WATERLINE + 8) continue;
      const y = WATERLINE + 6 + ((index * 7) % Math.max(6, floor - WATERLINE - 6));
      ctx.fillStyle = `rgba(220, 236, 244, ${(0.10 + light * 0.10).toFixed(3)})`;
      ctx.fillRect(x - camera.x, y, 26 + Math.sin(seconds + index) * 4, 1.1);
    }
  }

  // Broad patches of moss and dry heather, so the floor is a place and not a fill.
  for (const patch of MOSS_PATCHES) {
    const worldX = patch.x;
    if (worldX < camera.x - 120 || worldX > camera.x + VIEW.width + 120) continue;
    const ground = Math.min(WATERLINE, moorHeightAt(worldX));
    ctx.fillStyle = `rgba(${patch.tint}, ${(patch.alpha * (0.4 + light * 0.8)).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(worldX - camera.x, ground + patch.depth, patch.rx, patch.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The lit crust of moss along the dry edge, broken wherever the pool takes the floor.
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = `rgba(${light > 0.6 ? '155, 170, 96' : '126, 140, 76'}, ${(0.4 + light * 0.5).toFixed(3)})`;
  let runOpen = false;
  ctx.beginPath();
  for (let x = left; x <= right; x += STEP) {
    const floor = moorHeightAt(x);
    const dry = floor < WATERLINE;
    if (!dry) {
      runOpen = false;
      continue;
    }
    const px = x - camera.x;
    const py = Math.min(WATERLINE, floor);
    if (runOpen) ctx.lineTo(px, py);
    else {
      ctx.moveTo(px, py);
      runOpen = true;
    }
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(10, 14, 10, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Grass tufts and pebbles across the dry floor.
  ctx.lineWidth = 1.3;
  for (const tuft of GRASS) {
    const worldX = tuft.x;
    if (worldX < camera.x - 20 || worldX > camera.x + VIEW.width + 20) continue;
    if (moorHeightAt(worldX) > WATERLINE - 3) continue;
    const ground = moorHeightAt(worldX);
    const sway = Math.sin(seconds * 1.3 + worldX * 0.05) * 1.8;
    const x = worldX - camera.x;
    const bright = light > 0.55;
    ctx.strokeStyle = tuft.dark > 0.55
      ? `rgba(${bright ? '86, 104, 52' : '60, 72, 42'}, ${(0.55 + light * 0.3).toFixed(3)})`
      : `rgba(${bright ? '150, 164, 88' : '104, 118, 62'}, ${(0.5 + light * 0.34).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x, ground + 1);
    ctx.quadraticCurveTo(x + tuft.lean * 4 + sway, ground - tuft.height * 0.6, x + tuft.lean * 9 + sway, ground - tuft.height);
    ctx.stroke();
  }
  for (const pebble of PEBBLES) {
    if (pebble.x < camera.x || pebble.x > camera.x + VIEW.width) continue;
    if (moorHeightAt(pebble.x) > WATERLINE - 4) continue;
    const ground = moorHeightAt(pebble.x);
    const y = ground + 10 + pebble.y * 60;
    ctx.fillStyle = pebble.shade > 0.5 ? 'rgba(96, 104, 100, 0.4)' : 'rgba(48, 56, 50, 0.55)';
    ctx.beginPath();
    ctx.ellipse(pebble.x - camera.x, y, pebble.r * 2.1, pebble.r, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The column of broken light a low sun or a full moon throws across the pool. */
function drawWaterShimmer(ctx, camera, timeOfDay, seconds, low) {
  const t = wrap01(timeOfDay);
  const source = t > 0.63 || t < 0.05
    ? { x: moonPlace(t).x, tint: '198, 214, 244', strength: 0.5 }
    : t < 0.62
      ? { x: sunPlace(t).x, tint: '255, 208, 150', strength: 0.6 }
      : null;
  if (source === null) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let band = 0; band < 26; band += 1) {
    const y = WATERLINE + 6 + band * 4.4;
    const wobble = Math.sin(seconds * 1.3 + band * 0.7) * (4 + band * 0.7);
    const width = 40 + band * 3.4 + Math.sin(seconds * 0.8 + band) * 8;
    const alpha = source.strength * (1 - band / 30) * 0.16;
    ctx.fillStyle = `rgba(${source.tint}, ${alpha.toFixed(3)})`;
    ctx.fillRect(source.x - width / 2 + wobble, y, width, 1.6);
  }
  ctx.restore();
}

/** The near edge of the frame: black grass and reed heads, so the world has depth in front too. */
export function drawForeground(ctx, camera, timeOfDay, seconds) {
  ctx.save();
  const drift = camera.x * 0.22;
  for (const blade of FOREGROUND) {
    const x = ((blade.x - drift) % (VIEW.width + 120) + VIEW.width + 120) % (VIEW.width + 120) - 60;
    const sway = Math.sin(seconds * 1.1 + blade.x * 0.03) * 2.4;
    ctx.strokeStyle = `rgba(5, 7, 5, ${blade.alpha})`;
    ctx.lineWidth = blade.width;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.height + 4);
    ctx.quadraticCurveTo(x + blade.lean * 14 + sway, VIEW.height - blade.height * 0.6, x + blade.lean * 30 + sway * 2, VIEW.height - blade.height);
    ctx.stroke();
  }
  ctx.restore();
}

/** The drowned lamp post: a landmark in the shallows, the lamplighter who came before.
 * Fixed in the world, so every scene that walks past the pool sees the same post. */
const DROWNED_POST_X = 830;

export function drawDrownedPost(ctx, camera, timeOfDay, seconds) {
  const x = DROWNED_POST_X - camera.x;
  if (x < -80 || x > VIEW.width + 80) return;
  const surface = WATERLINE + 4;
  const light = 0.58 + 0.42 * daylightAt(timeOfDay);
  const lean = 0.085 + Math.sin(seconds * 0.55) * 0.003;
  ctx.save();
  // Its reflection lies broken in the pool below the waterline.
  ctx.globalAlpha = 0.22 * light;
  ctx.fillStyle = '#11161c';
  ctx.beginPath();
  ctx.moveTo(x - 7, surface);
  ctx.lineTo(x + 4, surface);
  ctx.lineTo(x + 1, surface + 30);
  ctx.lineTo(x - 5, surface + 24);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.translate(x, surface);
  ctx.rotate(lean);
  // The tarred post, pale along one weathered edge.
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(40, 34, 27, ${(0.78 + 0.22 * light).toFixed(3)})`;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, -104);
  ctx.stroke();
  ctx.strokeStyle = `rgba(176, 152, 108, ${(0.16 + 0.26 * light).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2.4, 0);
  ctx.lineTo(2.1, -99);
  ctx.stroke();
  // The cross-tree and its chain, and the lamp that went out long ago.
  ctx.strokeStyle = 'rgba(40, 34, 27, 0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-19, -101);
  ctx.lineTo(19, -105);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(64, 58, 48, 0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(12, -103);
  ctx.lineTo(12, -88);
  ctx.stroke();
  const lampX = 12;
  const lampY = -88;
  ctx.fillStyle = '#3a2f26';
  ctx.beginPath();
  ctx.moveTo(lampX - 8, lampY);
  ctx.lineTo(lampX + 8, lampY);
  ctx.lineTo(lampX + 5, lampY + 17);
  ctx.lineTo(lampX - 5, lampY + 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(118, 138, 150, ${(0.2 + 0.28 * light).toFixed(3)})`;
  ctx.fillRect(lampX - 5.4, lampY + 2, 10.8, 12);
  ctx.fillStyle = 'rgba(30, 26, 21, 0.9)';
  ctx.fillRect(lampX - 0.8, lampY, 1.6, 17);
  ctx.beginPath();
  ctx.moveTo(lampX - 9, lampY);
  ctx.lineTo(lampX, lampY - 6);
  ctx.lineTo(lampX + 9, lampY);
  ctx.closePath();
  ctx.fill();
  // A few reeds leaning at the waterline, so the post belongs to the pool.
  ctx.strokeStyle = `rgba(150, 136, 88, ${(0.35 + 0.3 * light).toFixed(3)})`;
  ctx.lineWidth = 1.8;
  for (let index = 0; index < 4; index += 1) {
    const base = -10 + index * 6;
    const sway = Math.sin(seconds * 1.05 + index) * 2.2;
    ctx.beginPath();
    ctx.moveTo(base, 6);
    ctx.quadraticCurveTo(base + sway, -14, base + sway * 1.6 + 4, -30 - index * 3);
    ctx.stroke();
  }
  ctx.restore();
}

/** Reed beds, bushes, flint, boughs and mushroom rings: the moor's gather-able things. */
export function drawGatheringNodes(ctx, nodes, camera, timeOfDay, seconds) {
  const light = daylightAt(timeOfDay);
  for (const node of nodes) {
    const x = node.x - camera.x;
    if (x < -90 || x > VIEW.width + 90) continue;
    const bare = nodeIsBare(node);
    const ground = node.y;
    ctx.save();
    ctx.translate(x, ground);
    if (node.kind === 'reed') drawReedBed(ctx, node, bare, seconds, light);
    else if (node.kind === 'bush') drawEmberberryBush(ctx, node, bare, seconds, light);
    else if (node.kind === 'rock') drawFlintOutcrop(ctx, node, bare, light);
    else if (node.kind === 'deadwood') drawFallenBough(ctx, node, bare, light);
    else if (node.kind === 'caps') drawEmbercapRing(ctx, node, bare, seconds);
    ctx.restore();
  }
}

function drawReedBed(ctx, node, bare, seconds, light) {
  const count = bare ? 3 : 5 + Math.round(node.scale * 3);
  const sway = Math.sin(seconds * 1.1 + node.sway) * 3;
  ctx.lineCap = 'round';
  for (let index = 0; index < count; index += 1) {
    const offset = (index - count / 2) * 7.4;
    const height = (30 + index * 5.6) * node.scale * (bare ? 0.52 : 1);
    const lean = sway + offset * 0.5;
    ctx.strokeStyle = `rgba(166, 150, 94, ${0.6 + light * 0.34})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.quadraticCurveTo(offset + lean * 0.4, -height * 0.65, offset + lean, -height);
    ctx.stroke();
    // A short blade flicking out of the base, so the bed reads as a clump and not a comb.
    ctx.strokeStyle = `rgba(138, 126, 76, ${0.5 + light * 0.3})`;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(offset, -2);
    ctx.quadraticCurveTo(offset + lean * 0.8 - 5, -height * 0.3, offset + lean * 1.2 - 11, -height * 0.44);
    ctx.stroke();
    if (!bare && index % 2 === 0) {
      ctx.fillStyle = 'rgba(148, 100, 56, 0.92)';
      ctx.beginPath();
      ctx.ellipse(offset + lean, -height - 1.5, 3.1, 7.2, lean * 0.02, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(196, 150, 94, 0.5)';
      ctx.beginPath();
      ctx.ellipse(offset + lean - 0.6, -height - 3.4, 1.3, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawEmberberryBush(ctx, node, bare, seconds) {
  const sway = Math.sin(seconds * 0.9 + node.sway) * 1.4;
  ctx.fillStyle = 'rgba(38, 54, 34, 0.95)';
  ctx.beginPath();
  ctx.ellipse(0, -16, 26 * node.scale, 17 * node.scale, 0, 0, Math.PI * 2);
  ctx.ellipse(-13 * node.scale, -23, 15 * node.scale, 12 * node.scale, 0, 0, Math.PI * 2);
  ctx.ellipse(14 * node.scale, -22, 13 * node.scale, 11 * node.scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(96, 118, 62, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(sway, -4);
  ctx.lineTo(sway + 2, -26);
  ctx.stroke();
  if (bare) return;
  const berries = [[-14, -20], [-6, -26], [4, -18], [12, -25], [18, -16], [-2, -33]];
  for (const berry of berries) {
    ctx.fillStyle = 'rgba(198, 72, 82, 0.95)';
    ctx.beginPath();
    ctx.arc(berry[0] * node.scale + sway, berry[1] * node.scale, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 184, 170, 0.75)';
    ctx.beginPath();
    ctx.arc(berry[0] * node.scale + sway - 0.7, berry[1] * node.scale - 0.8, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlintOutcrop(ctx, node, bare, light) {
  const scale = node.scale;
  ctx.fillStyle = 'rgba(70, 76, 82, 0.95)';
  ctx.beginPath();
  ctx.moveTo(-22 * scale, 2);
  ctx.lineTo(-12 * scale, -24 * scale);
  ctx.lineTo(2 * scale, -30 * scale);
  ctx.lineTo(16 * scale, -14 * scale);
  ctx.lineTo(20 * scale, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(150, 158, 168, ${0.5 + light * 0.35})`;
  ctx.beginPath();
  ctx.moveTo(-12 * scale, -24 * scale);
  ctx.lineTo(2 * scale, -30 * scale);
  ctx.lineTo(-2 * scale, -12 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(206, 214, 222, 0.4)';
  ctx.beginPath();
  ctx.moveTo(2 * scale, -30 * scale);
  ctx.lineTo(16 * scale, -14 * scale);
  ctx.lineTo(6 * scale, -14 * scale);
  ctx.closePath();
  ctx.fill();
  if (bare) {
    ctx.fillStyle = 'rgba(28, 32, 34, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12 * scale, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFallenBough(ctx, node, bare, light) {
  if (bare) {
    ctx.fillStyle = 'rgba(30, 26, 20, 0.7)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const scale = node.scale;
  ctx.strokeStyle = `rgba(110, 82, 54, ${0.72 + light * 0.2})`;
  ctx.lineWidth = 7 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26 * scale, -5);
  ctx.quadraticCurveTo(-4, -10 * scale, 24 * scale, -4);
  ctx.stroke();
  ctx.lineWidth = 3.2 * scale;
  ctx.beginPath();
  ctx.moveTo(-8 * scale, -8);
  ctx.lineTo(-2 * scale, -22 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12 * scale, -8 * scale);
  ctx.lineTo(20 * scale, -18 * scale);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(146, 116, 76, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-24 * scale, -7);
  ctx.quadraticCurveTo(-4, -12 * scale, 22 * scale, -6);
  ctx.stroke();
}

function drawEmbercapRing(ctx, node, bare, seconds) {
  const scale = node.scale;
  if (!bare) {
    const pulse = 0.5 + 0.5 * Math.sin(seconds * 1.4 + node.sway);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, -8, 2, 0, -8, 34 * scale);
    glow.addColorStop(0, `rgba(255, 138, 62, ${(0.20 + pulse * 0.12).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(255, 138, 62, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -8, 34 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const caps = [[-12, 0, 0.85], [-2, -2, 1], [9, 0, 0.75], [3, 4, 0.6]];
  for (const cap of caps) {
    const x = cap[0] * scale;
    const y = cap[1] * scale;
    const size = cap[2] * scale * (bare ? 0.4 : 1);
    if (size < 0.3) continue;
    ctx.strokeStyle = 'rgba(214, 196, 160, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 11 * size);
    ctx.stroke();
    ctx.fillStyle = 'rgba(206, 108, 48, 0.95)';
    ctx.beginPath();
    ctx.ellipse(x, y - 12 * size, 7 * size, 4.4 * size, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 190, 120, 0.7)';
    ctx.beginPath();
    ctx.ellipse(x - 1.4 * size, y - 13.4 * size, 2.6 * size, 1.3 * size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Ground fog that drifts over the floor at night, so the world keeps moving when nothing else does. */
export function drawGroundMist(ctx, camera, timeOfDay, seconds) {
  const t = wrap01(timeOfDay);
  const strength = t > 0.66 || t < 0.08 ? 0.5 : 0.16;
  ctx.save();
  for (let index = 0; index < 5; index += 1) {
    const drift = ((seconds * (7 + index * 2.5) + index * 260) % (VIEW.width + 420)) - 210;
    const y = WATERLINE + 16 + index * 17;
    const gradient = ctx.createRadialGradient(drift, y, 8, drift, y, 220);
    gradient.addColorStop(0, `rgba(190, 200, 200, ${(strength * 0.16).toFixed(3)})`);
    gradient.addColorStop(1, 'rgba(190, 200, 200, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(drift, y, 220, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function blend(hexA, hexB, k) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return `rgb(${Math.round(a.r + (b.r - a.r) * k)}, ${Math.round(a.g + (b.g - a.g) * k)}, ${Math.round(a.b + (b.b - a.b) * k)})`;
}

function hexToRgb(color) {
  if (color.startsWith('rgb')) {
    const parts = color.match(/\d+/g).map(Number);
    return { r: parts[0], g: parts[1], b: parts[2] };
  }
  const value = Number.parseInt(color.replace('#', ''), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

/** Push a colour toward black for night, without losing its hue. */
export function dim(color, k) {
  const rgb = hexToRgb(color);
  return `rgb(${Math.round(rgb.r * k)}, ${Math.round(rgb.g * k)}, ${Math.round(rgb.b * k)})`;
}

function buildGrass() {
  const next = seededRandom(7719);
  const tufts = [];
  for (let index = 0; index < 900; index += 1) {
    tufts.push({
      x: 60 + index * 2.9 + next() * 2.4,
      lean: -0.5 + next(),
      height: 7 + next() * 15,
      dark: next(),
    });
  }
  return tufts;
}

function buildPebbles() {
  const next = seededRandom(4211);
  const pebbles = [];
  for (let index = 0; index < 260; index += 1) {
    pebbles.push({ x: next() * 2700, y: next(), r: 1 + next() * 2.2, shade: next() });
  }
  return pebbles;
}

function buildMoss() {
  const next = seededRandom(3117);
  const patches = [];
  for (let index = 0; index < 120; index += 1) {
    patches.push({
      x: next() * 2700,
      depth: 16 + next() * 120,
      rx: 26 + next() * 86,
      ry: 5 + next() * 13,
      tint: next() > 0.62 ? '96, 104, 58' : next() > 0.3 ? '70, 80, 48' : '52, 60, 40',
      alpha: 0.12 + next() * 0.14,
    });
  }
  return patches;
}

function buildForeground() {
  const next = seededRandom(8123);
  const blades = [];
  for (let index = 0; index < 420; index += 1) {
    blades.push({
      x: -60 + index * 3.4 + next() * 3,
      height: 16 + next() * 58,
      lean: -0.55 + next() * 1.1,
      width: 1.4 + next() * 2.4,
      alpha: 0.55 + next() * 0.45,
    });
  }
  return blades;
}

function buildDeadTrees() {
  const next = seededRandom(991);
  const trees = [];
  let x = 60;
  for (let index = 0; index < 22; index += 1) {
    trees.push({
      x,
      scale: 0.55 + next() * 1.15,
      lean: -0.34 + next() * 0.68,
      arms: 1 + Math.floor(next() * 4),
    });
    x += 70 + next() * 190;
  }
  return trees;
}

// The tables the drawing reads, built once from the seeded generator above.
const GRASS = buildGrass();
const PEBBLES = buildPebbles();
const DEAD_TREES = buildDeadTrees();
const MOSS_PATCHES = buildMoss();
const FOREGROUND = buildForeground();
