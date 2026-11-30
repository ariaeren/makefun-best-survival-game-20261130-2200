// The sky over the moor: the day-night gradient, the sun going down while the moon comes up, a
// scatter of stars, slow cloud bands and the mist that sits on the horizon at dusk.

import { HORIZON, VIEW } from '../config.js';
import { darknessAt, daylightAt, moonPlace, skyPalette, starField, sunPlace, wrap01 } from '../world/daynight.js';

const STARS = starField(120);

export function drawSky(ctx, timeOfDay, seconds) {
  const t = wrap01(timeOfDay);
  const palette = skyPalette(t);
  const gradient = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
  gradient.addColorStop(0, palette.top);
  gradient.addColorStop(0.62, mixToward(palette.top, palette.low, 0.55));
  gradient.addColorStop(1, palette.low);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, HORIZON + 60);

  drawStars(ctx, t, seconds);

  const moon = moonPlace(t);
  if (moon.visible) drawMoon(ctx, moon, 1 - darknessAt(t) * 0.3);
  const sun = sunPlace(t);
  if (sun.visible) drawSun(ctx, sun, palette);
  drawClouds(ctx, t, seconds, palette);
  return palette;
}

function drawStars(ctx, t, seconds) {
  const alpha = Math.min(1, Math.max(0, (1 - daylightAt(t) - 0.16) * 2.4));
  if (alpha <= 0.02) return;
  for (const star of STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(seconds * 1.6 + star.twinkle);
    ctx.fillStyle = `rgba(226, 236, 255, ${(0.9 * alpha * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMoon(ctx, moon, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const halo = ctx.createRadialGradient(moon.x, moon.y, 4, moon.x, moon.y, 118);
  halo.addColorStop(0, 'rgba(214, 230, 255, 0.42)');
  halo.addColorStop(0.45, 'rgba(180, 204, 240, 0.14)');
  halo.addColorStop(1, 'rgba(150, 176, 220, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, 88, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f2f6ff';
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(172, 188, 216, 0.55)';
  for (const crater of [[-7, -5, 5], [6, 4, 4], [-2, 9, 3], [9, -8, 2.4]]) {
    ctx.beginPath();
    ctx.arc(moon.x + crater[0], moon.y + crater[1], crater[2], 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSun(ctx, sun, palette) {
  const low = sun.y > 190;
  const glowRadius = low ? 190 : 140;
  const haze = ctx.createRadialGradient(sun.x, sun.y, 6, sun.x, sun.y, glowRadius);
  haze.addColorStop(0, low ? 'rgba(255, 196, 122, 0.75)' : 'rgba(255, 244, 206, 0.5)');
  haze.addColorStop(0.35, low ? 'rgba(255, 160, 96, 0.26)' : 'rgba(255, 226, 170, 0.18)');
  haze.addColorStop(1, 'rgba(255, 210, 140, 0)');
  ctx.fillStyle = haze;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, glowRadius, 0, Math.PI * 2);
  ctx.fill();
  if (low) {
    // A flat flare laid along the horizon as the sun goes down.
    const flare = ctx.createLinearGradient(sun.x - 320, 0, sun.x + 320, 0);
    flare.addColorStop(0, 'rgba(255, 176, 110, 0)');
    flare.addColorStop(0.5, 'rgba(255, 190, 128, 0.28)');
    flare.addColorStop(1, 'rgba(255, 176, 110, 0)');
    ctx.fillStyle = flare;
    ctx.fillRect(sun.x - 320, sun.y - 26, 640, 26);
  }
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, low ? 24 : 19, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, t, seconds, palette) {
  const warm = t > 0.52 && t < 0.72;
  const bands = [
    { y: 92, speed: 5, alpha: warm ? 0.30 : 0.22, width: 300, height: 17, offset: 40 },
    { y: 140, speed: 3.4, alpha: warm ? 0.22 : 0.18, width: 420, height: 13, offset: 700 },
    { y: 62, speed: 7, alpha: warm ? 0.16 : 0.14, width: 220, height: 10, offset: 1100 },
  ];
  ctx.save();
  for (const band of bands) {
    ctx.fillStyle = warm ? `rgba(255, 206, 166, ${band.alpha})` : `rgba(232, 236, 240, ${band.alpha})`;
    const x = ((band.offset + seconds * band.speed) % (VIEW.width + band.width)) - band.width;
    ctx.beginPath();
    ctx.ellipse(x, band.y, band.width / 2, band.height, 0, 0, Math.PI * 2);
    ctx.ellipse(x + band.width * 0.32, band.y + 3, band.width / 3.4, band.height * 0.72, 0, 0, Math.PI * 2);
    ctx.ellipse(x - band.width * 0.3, band.y + 2, band.width / 3.8, band.height * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Three crows crossing the sky: the smallest moving thing that makes the moor feel alive. */
export function drawCrows(ctx, seconds, timeOfDay) {
  const t = wrap01(timeOfDay);
  if (t > 0.62 && t < 0.9) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(16, 16, 20, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let index = 0; index < 3; index += 1) {
    const x = ((seconds * (22 + index * 6) + index * 320) % 1500) - 110;
    const y = 96 + index * 26 + Math.sin(seconds * 0.6 + index) * 7;
    const flap = Math.sin(seconds * 6 + index * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 7, y + flap);
    ctx.quadraticCurveTo(x - 3, y - 2, x, y);
    ctx.quadraticCurveTo(x + 3, y - 2, x + 7, y + flap);
    ctx.stroke();
  }
  ctx.restore();
}

/** A soft haze lying on the horizon, thicker at dawn and dusk. */
export function drawHorizonMist(ctx, timeOfDay, seconds) {
  const t = wrap01(timeOfDay);
  const edge = Math.min(Math.abs(t - 0.1), Math.abs(t - 0.7), Math.abs(t - 0.94));
  const strength = 0.5 - Math.min(0.42, edge * 4);
  if (strength <= 0) return;
  const gradient = ctx.createLinearGradient(0, HORIZON - 46, 0, HORIZON + 26);
  gradient.addColorStop(0, 'rgba(226, 216, 208, 0)');
  gradient.addColorStop(0.55, `rgba(226, 216, 208, ${(strength * 0.5).toFixed(3)})`);
  gradient.addColorStop(1, 'rgba(226, 216, 208, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, HORIZON - 46, VIEW.width, 72);
  ctx.fillStyle = 'rgba(240, 236, 228, 0.05)';
  for (let band = 0; band < 3; band += 1) {
    const y = HORIZON - 12 + band * 11;
    const drift = Math.sin(seconds * 0.22 + band * 1.7) * 26;
    ctx.fillRect(-40 + drift, y, VIEW.width + 80, 5);
  }
}

function mixToward(a, b, k) {
  const parse = (value) => value.match(/\d+/g).map(Number);
  const [ar, ag, ab] = parse(a);
  const [br, bg, bb] = parse(b);
  return `rgb(${Math.round(ar + (br - ar) * k)}, ${Math.round(ag + (bg - ag) * k)}, ${Math.round(ab + (bb - ab) * k)})`;
}
