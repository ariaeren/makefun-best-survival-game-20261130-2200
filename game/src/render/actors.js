// Everyone and everything that stands on the moor: the hooded lamplighter with the lamp at their
// belt, the gloam hounds with their ember eyes, and the three things hands can build — a stone
// campfire, a stake fence and an A-frame lean-to.

import { PLAYER } from '../config.js';

export function drawPlayer(ctx, player, camera, seconds, rimSide = 0) {
  const x = player.x - camera.x;
  const y = player.y;
  const swing = Math.sin(player.stepClock) * (Math.abs(player.vx) > 22 ? 1 : 0);
  const bob = Math.abs(Math.abs(player.vx) > 22 ? Math.sin(player.stepClock * 2) : Math.sin(player.breathClock * 1.6)) * 1.6;
  const facing = player.facing;
  const hurt = player.hurtClock > 0;

  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.translate(x, y - bob);
  ctx.scale(facing * 1.26, 1.26);

  // Legs: two dark strokes, the stride broken by the walk clock.
  ctx.strokeStyle = '#2a2b25';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -18);
  ctx.lineTo(-4 + swing * 7, -2);
  ctx.stroke();
  ctx.strokeStyle = '#232420';
  ctx.beginPath();
  ctx.moveTo(2, -18);
  ctx.lineTo(4 - swing * 7, -2);
  ctx.stroke();

  // A rim of warm light down the side that faces the fire, so the body reads at night.
  if (rimSide !== 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255, 176, 96, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rimSide * 12, -52);
    ctx.quadraticCurveTo(rimSide * 18, -30, rimSide * 14, -8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 200, 140, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(1 + rimSide * 4, -56, 10, rimSide > 0 ? -0.8 : Math.PI * 0.2, rimSide > 0 ? Math.PI * 0.6 : Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
  }

  // The cloak: a swaying bell of moss-green wool, hem catching the light.
  const cloakGradient = ctx.createLinearGradient(0, -56, 0, -6);
  cloakGradient.addColorStop(0, hurt ? '#8d5a4a' : '#4c5a3c');
  cloakGradient.addColorStop(1, hurt ? '#4a2f28' : '#222a20');
  ctx.fillStyle = cloakGradient;
  ctx.beginPath();
  ctx.moveTo(-13, -50);
  ctx.quadraticCurveTo(-19, -30, -15 - swing * 2, -7);
  ctx.quadraticCurveTo(0, -2, 15 + swing * 2, -7);
  ctx.quadraticCurveTo(19, -30, 13, -50);
  ctx.closePath();
  ctx.fill();

  // A reed belt and a small satchel: the gatherer's kit, readable at a glance.
  ctx.strokeStyle = '#8a7444';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-12, -30);
  ctx.quadraticCurveTo(0, -26, 12, -30);
  ctx.stroke();
  ctx.fillStyle = '#5d4527';
  ctx.fillRect(8, -27, 8, 9);

  // Hood and face.
  ctx.fillStyle = hurt ? '#6c4136' : '#39432f';
  ctx.beginPath();
  ctx.arc(1, -56, 11, Math.PI * 0.86, Math.PI * 2.16);
  ctx.lineTo(9, -46);
  ctx.lineTo(-10, -47);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0d100e';
  ctx.beginPath();
  ctx.ellipse(4, -53, 6.4, 5.2, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(240, 206, 158, 0.95)';
  ctx.beginPath();
  ctx.arc(7.4, -54.4, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms and what they carry: a spear on the shoulder, a torch held high, or the lamp.
  const swinging = player.attackClock > 0;
  const arc = swinging ? Math.sin((1 - player.attackClock / PLAYER.attackSeconds) * Math.PI) : 0;
  ctx.save();
  ctx.translate(9, -40);
  if (player.spearOut) {
    ctx.rotate(swinging ? -0.9 + arc * 1.9 : -0.22);
    ctx.strokeStyle = '#8c6b41';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(34, -18);
    ctx.stroke();
    ctx.fillStyle = '#c9d3d8';
    ctx.beginPath();
    ctx.moveTo(33, -20);
    ctx.lineTo(46, -25);
    ctx.lineTo(37, -13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(210, 220, 226, 0.5)';
    ctx.beginPath();
    ctx.moveTo(35, -21);
    ctx.lineTo(44, -24);
    ctx.lineTo(38, -17);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.rotate(swinging ? -0.8 + arc * 1.5 : 0.2);
    ctx.fillStyle = '#3c4632';
    ctx.fillRect(-2, -4, 12, 6);
    if (player.torchLit) {
      ctx.strokeStyle = '#8c6b41';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(6, -26);
      ctx.stroke();
      drawFlame(ctx, 6, -29, 9, seconds, 1.05);
    }
  }
  ctx.restore();

  // The lamp at the belt: the lamplighter's office, and the warm note in a cold frame.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lampGlow = ctx.createRadialGradient(13, -24, 1, 13, -24, 19);
  lampGlow.addColorStop(0, 'rgba(255, 184, 92, 0.4)');
  lampGlow.addColorStop(1, 'rgba(255, 168, 70, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(13, -24, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#3d3a2e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(12, -27);
  ctx.lineTo(12, -30);
  ctx.stroke();
  ctx.fillStyle = '#2c2a22';
  ctx.fillRect(9.6, -27.6, 5, 6);
  ctx.fillStyle = '#ffcd7e';
  ctx.fillRect(10.8, -26.4, 2.6, 3.4);

  ctx.restore();
}

/** Hounds: low, long and wrong-jointed, with a ridge of spines and two coals for eyes. */
export function drawHound(ctx, hound, camera, seconds, night = false) {
  const x = hound.x - camera.x;
  const y = hound.y;
  if (x < -140 || x > 1440) return;
  const facing = hound.dir;
  const lunging = hound.state === 'lunge';
  const hurt = hound.hurtClock > 0;
  const crouch = lunging ? 6 : hound.state === 'recoil' ? 3 : 0;

  ctx.save();
  ctx.globalAlpha = hound.dead ? 0.72 : 0.38;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, y + 1, hound.dead ? 34 : 30, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.translate(x, y);
  ctx.scale(facing * 1.44, 1.44);
  if (hound.dead) ctx.rotate(0.16);

  const bodyY = hound.dead ? -4 : -22 - crouch;
  const coat = hurt ? '#6e3c2e' : night ? '#262c38' : hound.bold ? '#22242c' : '#1c2028';
  const rim = hurt ? 'rgba(240, 170, 130, 0.6)' : night ? 'rgba(196, 212, 240, 0.48)' : hound.bold ? 'rgba(212, 202, 232, 0.72)' : 'rgba(160, 178, 210, 0.5)';

  // Tail: a thin kinked cord held out straight when it runs.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, bodyY + 2);
  ctx.quadraticCurveTo(-34, bodyY + (lunging ? -6 : 2), -42, bodyY + (lunging ? -10 : -6));
  ctx.stroke();

  // The barrel of the body, deep in the chest and narrow at the hips.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-24, bodyY + 10);
  ctx.quadraticCurveTo(-27, bodyY - 4, -16, bodyY - 9);
  ctx.quadraticCurveTo(-2, bodyY - 11, 10, bodyY - 8);
  ctx.quadraticCurveTo(22, bodyY - 6, 24, bodyY + 3);
  ctx.quadraticCurveTo(20, bodyY + 12, 4, bodyY + 12);
  ctx.quadraticCurveTo(-14, bodyY + 13, -24, bodyY + 10);
  ctx.closePath();
  ctx.fill();

  // Legs: two pairs, long and hinged, stretched out in the lunge.
  const stride = lunging ? 12 : Math.sin(seconds * 5.4 + hound.id) * 4;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 4.2;
  const leg = (hipX, kneeX, footX) => {
    ctx.beginPath();
    ctx.moveTo(hipX, bodyY + 10);
    ctx.lineTo(kneeX, bodyY + 20);
    ctx.lineTo(footX, bodyY + 30);
    ctx.stroke();
  };
  leg(-16, -20 - stride, -26 - stride);
  leg(-8, -12 + stride, -18 + stride);
  leg(12, 18 + stride, 10 + stride);
  leg(20, 26 - stride, 20 - stride);
  // Paws.
  ctx.lineWidth = 2.4;
  for (const paw of [[-26 - stride, bodyY + 30], [-18 + stride, bodyY + 30], [10 + stride, bodyY + 30], [20 - stride, bodyY + 30]]) {
    ctx.beginPath();
    ctx.moveTo(paw[0] - 2, paw[1]);
    ctx.lineTo(paw[0] + 1.6, paw[1]);
    ctx.stroke();
  }

  // Spine ridge: a jagged mane from shoulders to hips.
  ctx.strokeStyle = hurt ? '#8a5642' : '#454c58';
  ctx.lineWidth = 1.7;
  for (let index = 0; index < 6; index += 1) {
    const spineX = -18 + index * 7;
    const lift = 5 + Math.sin(index * 1.4) * 3 + (lunging ? 2 : 0);
    ctx.beginPath();
    ctx.moveTo(spineX, bodyY - 8);
    ctx.lineTo(spineX - 3, bodyY - 8 - lift);
    ctx.stroke();
  }

  // Neck and head: a wedge, jaw open when it lunges.
  const headX = 30;
  const headY = bodyY - 12;
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(10, bodyY - 9);
  ctx.quadraticCurveTo(22, bodyY - 20, headX - 2, headY - 2);
  ctx.lineTo(headX + 12, headY + 2);
  ctx.lineTo(headX + 9, headY + 8);
  ctx.quadraticCurveTo(24, bodyY + 2, 16, bodyY + 6);
  ctx.closePath();
  ctx.fill();
  // Upper skull and ear.
  ctx.beginPath();
  ctx.moveTo(headX - 2, headY - 5);
  ctx.lineTo(headX + 8, headY - 14);
  ctx.lineTo(headX + 6, headY - 2);
  ctx.closePath();
  ctx.fill();
  // Jaw.
  ctx.beginPath();
  ctx.moveTo(headX + 2, headY + 5);
  ctx.lineTo(headX + 13, headY + 9);
  ctx.lineTo(headX + 9, headY + 12);
  ctx.lineTo(headX + 1, headY + 9);
  ctx.closePath();
  ctx.fill();
  // Teeth in the open mouth.
  if (!hound.dead) {
    ctx.fillStyle = 'rgba(240, 236, 224, 0.9)';
    for (let index = 0; index < 4; index += 1) {
      ctx.beginPath();
      ctx.moveTo(headX + 3 + index * 2.6, headY + 4.6);
      ctx.lineTo(headX + 4.2 + index * 2.6, headY + 7.4);
      ctx.lineTo(headX + 5.2 + index * 2.6, headY + 4.8);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Cold rim along the spine and skull.
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-24, bodyY + 6);
  ctx.quadraticCurveTo(-16, bodyY - 9, 2, bodyY - 10);
  ctx.quadraticCurveTo(16, bodyY - 9, 24, bodyY - 1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(headX - 1, headY - 5);
  ctx.lineTo(headX + 8, headY - 13);
  ctx.stroke();

  if (!hound.dead) {
    // The eyes: two coals, and the haze they throw.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const eyeGlow = ctx.createRadialGradient(headX + 5, headY, 1, headX + 5, headY, 22);
    eyeGlow.addColorStop(0, 'rgba(255, 140, 60, 0.5)');
    eyeGlow.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.arc(headX + 5, headY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = hound.bold ? '#ffe3b0' : '#ff9a4e';
    ctx.beginPath();
    ctx.arc(headX + 4, headY - 0.6, 2.1, 0, Math.PI * 2);
    ctx.arc(headX + 8.6, headY + 0.4, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** After the night wash: the fire catches the hounds' coats and their eyes still burn. */
export function drawHoundNightGlow(ctx, hound, camera, seconds, fireX) {
  const x = hound.x - camera.x;
  if (x < -160 || x > 1460 || hound.dead) return;
  const y = hound.y;
  const s = 1.44;
  const facing = hound.dir;
  const crouch = hound.state === 'lunge' ? 6 : hound.state === 'recoil' ? 3 : 0;
  const eyeX = x + facing * 44;
  const eyeY = y - (34 + crouch) * s + 1;

  ctx.save();
  if (fireX !== null && Math.abs(fireX - hound.x) < 400) {
    // A pool of warm air around the animal: it is standing at the edge of the light.
    ctx.globalCompositeOperation = 'lighter';
    const heat = ctx.createRadialGradient(x, y - 26, 3, x, y - 26, 62);
    heat.addColorStop(0, 'rgba(255, 152, 70, 0.2)');
    heat.addColorStop(1, 'rgba(255, 130, 50, 0)');
    ctx.fillStyle = heat;
    ctx.beginPath();
    ctx.arc(x, y - 26, 62, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, 22);
  halo.addColorStop(0, 'rgba(255, 158, 72, 0.42)');
  halo.addColorStop(1, 'rgba(255, 120, 44, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hound.bold ? '#fff0c8' : '#ffb066';
  ctx.beginPath();
  ctx.arc(eyeX - facing * 2.4, eyeY, 2.1, 0, Math.PI * 2);
  ctx.arc(eyeX + facing * 2.4, eyeY - 0.6, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** After the night wash: the lamp side of the player still catches the camp's warmth. */
export function drawPlayerNightRim(ctx, player, camera, seconds, side) {
  if (side === 0) return;
  const x = player.x - camera.x;
  const y = player.y;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255, 178, 100, 0.4)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + side * 12, y - 54);
  ctx.quadraticCurveTo(x + side * 19, y - 30, x + side * 15, y - 8);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 206, 150, 0.32)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x + 1 + side * 4, y - 58, 10, side > 0 ? -0.7 : Math.PI * 0.2, side > 0 ? Math.PI * 0.55 : Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}

/** The campfire: a ring of wet stones, crossed logs, and a flame that leans with the wind. */
export function drawCampfire(ctx, structure, camera, seconds, lit) {
  const x = structure.x - camera.x;
  const y = structure.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.3, 1.3);

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 30, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5a615f';
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(angle) * 25, Math.sin(angle) * 4 + 1, 5.4, 3.6, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5f4326';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-15, -4);
  ctx.lineTo(14, -8);
  ctx.stroke();
  ctx.strokeStyle = '#472f1b';
  ctx.beginPath();
  ctx.moveTo(-13, -9);
  ctx.lineTo(15, -3);
  ctx.stroke();

  // The night's gathered wood, stacked within reach of the fire.
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(30, -2);
  ctx.lineTo(58, -6);
  ctx.moveTo(30, -7);
  ctx.lineTo(56, -11);
  ctx.moveTo(32, -12);
  ctx.lineTo(54, -16);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(198, 160, 108, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(32, -4.4);
  ctx.lineTo(57, -8.4);
  ctx.stroke();

  if (lit) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const floor = ctx.createRadialGradient(0, 2, 4, 0, 2, 120);
    floor.addColorStop(0, 'rgba(255, 164, 80, 0.26)');
    floor.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.ellipse(0, 2, 120, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    const glow = ctx.createRadialGradient(0, -16, 4, 0, -16, 150);
    glow.addColorStop(0, 'rgba(255, 168, 84, 0.34)');
    glow.addColorStop(0.4, 'rgba(255, 132, 54, 0.13)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -16, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawFlame(ctx, 0, -6, 25, seconds, 1.5);
    drawFlame(ctx, -7, -5, 14, seconds + 1.7, 1.0);
    drawFlame(ctx, 8, -5, 12, seconds + 3.1, 0.9);
    // A billy can on a green stick, hung over the flames.
    ctx.strokeStyle = '#6b5230';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(-16, -40);
    ctx.lineTo(30, -26);
    ctx.stroke();
    ctx.fillStyle = '#3b3d3a';
    ctx.beginPath();
    ctx.roundRect(-24, -38, 20, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#565a55';
    ctx.beginPath();
    ctx.ellipse(-14, -38, 10, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a8f88';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-26, -30);
    ctx.lineTo(-2, -27);
    ctx.stroke();
    // Sparks drift up on the wind.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let index = 0; index < 7; index += 1) {
      const rise = (seconds * (26 + index * 9) + index * 37) % 120;
      const drift = Math.sin(seconds * 1.4 + index) * (6 + rise * 0.13);
      ctx.fillStyle = `rgba(255, 170, 88, ${(0.75 * (1 - rise / 120)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(drift, -18 - rise, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(190, 190, 190, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, -4, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFlame(ctx, x, y, height, seconds, scale) {
  const flicker = Math.sin(seconds * 7.3) * 0.12 + Math.sin(seconds * 3.1 + 1.2) * 0.08;
  const lean = Math.sin(seconds * 2.3) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const flame = ctx.createLinearGradient(0, -height, 0, 0);
  flame.addColorStop(0, 'rgba(255, 226, 150, 0.95)');
  flame.addColorStop(0.42, 'rgba(255, 158, 62, 0.92)');
  flame.addColorStop(1, 'rgba(196, 62, 26, 0.35)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.quadraticCurveTo(-10 - flicker * 8, -height * 0.55, lean, -height * (1 + flicker));
  ctx.quadraticCurveTo(9 + flicker * 6, -height * 0.5, 7, 0);
  ctx.quadraticCurveTo(0, 4, -7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 208, 0.8)';
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.quadraticCurveTo(-4, -height * 0.4, lean * 0.5, -height * 0.62);
  ctx.quadraticCurveTo(4, -height * 0.35, 3, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The lean-to: a back wall of stacked reed, a thatch roof sloping down to the open side, a bed. */
export function drawLeanTo(ctx, structure, camera, seconds) {
  const x = structure.x - camera.x;
  const y = structure.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.66, 1.66);

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(-6, 1, 56, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // The dark inside of the shelter, open to the left.
  ctx.fillStyle = '#100d09';
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.lineTo(-50, -20);
  ctx.lineTo(34, -72);
  ctx.lineTo(36, 0);
  ctx.closePath();
  ctx.fill();

  // Back wall: stacked reed bundles, lighter than the dark inside.
  ctx.fillStyle = '#57462b';
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(28, -64);
  ctx.lineTo(38, -72);
  ctx.lineTo(39, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 22, 13, 0.5)';
  ctx.lineWidth = 0.9;
  for (let index = 0; index < 5; index += 1) {
    ctx.beginPath();
    ctx.moveTo(29 + index * 2, -62 + index * 2);
    ctx.lineTo(30 + index * 2, -2);
    ctx.stroke();
  }

  // Roof: a thick band of thatch from the ridge at the back to the low front edge.
  const thatch = ctx.createLinearGradient(-50, -22, 36, -70);
  thatch.addColorStop(0, '#5c4c2c');
  thatch.addColorStop(0.5, '#94804e');
  thatch.addColorStop(1, '#ab9460');
  ctx.fillStyle = thatch;
  ctx.beginPath();
  ctx.moveTo(-52, -14);
  ctx.lineTo(-46, -28);
  ctx.lineTo(38, -78);
  ctx.lineTo(44, -62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40, 32, 18, 0.45)';
  ctx.lineWidth = 1;
  for (let index = 0; index < 12; index += 1) {
    const k = index / 11;
    ctx.beginPath();
    ctx.moveTo(-48 + k * 84, -22 - k * 48);
    ctx.lineTo(-44 + k * 84, -30 - k * 46);
    ctx.stroke();
  }
  // The ridge pole and its lashing, and the two stakes that carry the front edge.
  ctx.strokeStyle = '#6d5230';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40, -84);
  ctx.lineTo(44, 0);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-50, -12);
  ctx.lineTo(44, -74);
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.lineTo(-49, -26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(206, 178, 120, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(38, -80);
  ctx.lineTo(46, -70);
  ctx.stroke();

  // A bundle of cut reeds leans on the back wall: what the gatherer hauled home.
  ctx.strokeStyle = '#a3915a';
  ctx.lineWidth = 1.6;
  for (let index = 0; index < 5; index += 1) {
    ctx.beginPath();
    ctx.moveTo(48 + index * 2.2, 0);
    ctx.lineTo(40 + index * 2.6, -34 - index * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(80, 62, 34, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(40, -12);
  ctx.lineTo(53, -10);
  ctx.stroke();

  // The bed: dry bracken under a folded hide.
  ctx.fillStyle = '#6b5a35';
  ctx.beginPath();
  ctx.ellipse(-14, -5, 24, 5, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6b4a';
  ctx.beginPath();
  ctx.ellipse(-16, -7.4, 17, 3.6, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(236, 206, 156, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-28, -7);
  ctx.lineTo(-4, -9);
  ctx.stroke();

  // A lamp hangs under the roof: the camp's second light.
  ctx.strokeStyle = '#3a3527';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-4, -50);
  ctx.lineTo(-4, -38);
  ctx.stroke();
  ctx.fillStyle = '#332f24';
  ctx.fillRect(-7, -38, 6.4, 8);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lamp = ctx.createRadialGradient(-4, -34, 1, -4, -34, 30);
  lamp.addColorStop(0, 'rgba(255, 190, 110, 0.45)');
  lamp.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(-4, -34, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd28a';
  ctx.fillRect(-5.8, -36, 3.4, 4.8);
  ctx.restore();
}

/** The stake fence: driven poles, a lashing, and the cracks a lunge leaves. */
export function drawFence(ctx, structure, camera) {
  const x = structure.x - camera.x;
  const y = structure.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.25, 1.25);
  const stakes = [-20, -7, 6, 19];
  for (let index = 0; index < stakes.length; index += 1) {
    const stakeX = stakes[index];
    const top = -40 - (index % 2) * 6;
    ctx.fillStyle = index % 2 === 0 ? '#6b5233' : '#5b452b';
    ctx.beginPath();
    ctx.moveTo(stakeX - 3.6, 0);
    ctx.lineTo(stakeX - 2.4, top);
    ctx.lineTo(stakeX + 1, top - 6);
    ctx.lineTo(stakeX + 3.6, top);
    ctx.lineTo(stakeX + 3.4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 18, 14, 0.5)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(stakeX, top + 4);
    ctx.lineTo(stakeX + 0.6, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = '#7d6038';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-23, -26);
  ctx.lineTo(22, -31);
  ctx.stroke();
  ctx.strokeStyle = '#8a7444';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-23, -26);
  ctx.lineTo(-21, -22);
  ctx.moveTo(22, -31);
  ctx.lineTo(20, -27);
  ctx.stroke();
  if (structure.hp < 3) {
    ctx.strokeStyle = 'rgba(16, 14, 10, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -38);
    ctx.lineTo(-2, -20);
    ctx.lineTo(-6, -2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The floating "E · gather" (or "F · build") hint, drawn over the thing it names. */
export function drawWorldHint(ctx, x, y, text, camera, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '10px "Liberation Sans", sans-serif';
  const width = ctx.measureText(text).width + 16;
  const left = x - camera.x - width / 2;
  ctx.fillStyle = 'rgba(12, 14, 11, 0.8)';
  ctx.strokeStyle = 'rgba(216, 199, 154, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(left, y - 30, width, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8dcbc';
  ctx.textAlign = 'center';
  ctx.fillText(text, x - camera.x, y - 17);
  ctx.restore();
}
