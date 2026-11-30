// The moor's clock: it turns the day fraction into the sky's colours, the sun's and moon's places,
// the names the HUD shows, and how dark the world is. Pure functions, no state, no drawing.

import { SKY_KEYS } from '../config.js';

const NAMES = [
  { until: 0.06, name: 'FIRST LIGHT' },
  { until: 0.16, name: 'DAWN' },
  { until: 0.34, name: 'MORNING' },
  { until: 0.52, name: 'HIGH DAY' },
  { until: 0.62, name: 'GOLDEN HOUR' },
  { until: 0.70, name: 'DUSK' },
  { until: 0.80, name: 'NIGHTFALL' },
  { until: 0.94, name: 'DEEP NIGHT' },
  { until: 1.01, name: 'BEFORE DAWN' },
];

/** The moor's day fraction (0 at first light, 1 as the last of the night ends) as a readable phase. */
export function phaseName(timeOfDay) {
  const t = wrap01(timeOfDay);
  for (const entry of NAMES) if (t < entry.until) return entry.name;
  return 'DEEP NIGHT';
}

export function wrap01(value) {
  const whole = Math.floor(value);
  return value - whole;
}

/** How exposed the moor is: 1 in full day, 0 in deep night, eased so dusk lingers a little. */
export function daylightAt(timeOfDay) {
  const t = wrap01(timeOfDay);
  if (t >= 0.66 && t < 0.74) return 0.5 - (t - 0.66) / 0.08 * 0.42;
  if (t >= 0.74) return Math.max(0.06, 0.08 + (0.06 - Math.min(0.02, (t - 0.74) * 0.02)));
  if (t < 0.10) return 0.1 + t / 0.10 * 0.34;
  if (t < 0.20) return 0.44 + (t - 0.10) / 0.10 * 0.5;
  if (t < 0.58) return 0.94;
  return 0.94 - (t - 0.58) / 0.08 * 0.44;
}

/** Darkness over the world, 0 by day and up to 0.62 in the small hours. */
export function darknessAt(timeOfDay) {
  return (1 - daylightAt(timeOfDay)) * 0.62;
}

/** Is it the hour the gloam hounds walk? */
export function isNight(timeOfDay) {
  const t = wrap01(timeOfDay);
  return t >= 0.70 || t < 0.055;
}

/** The sun's place across the sky: it rises left of the moor and sets right of it. */
export function sunPlace(timeOfDay) {
  const t = wrap01(timeOfDay);
  const arc = clamp01((t - 0.055) / 0.60);
  return { x: 90 + arc * 1100, y: 246 - Math.sin(arc * Math.PI) * 196, visible: t > 0.045 && t < 0.665 };
}

/** The moon's place: up through the night, opposite the sun. */
export function moonPlace(timeOfDay) {
  const t = wrap01(timeOfDay);
  const arc = clamp01((t - 0.60) / 0.44);
  return { x: 132 + arc * 1010, y: 242 - Math.sin(arc * Math.PI) * 184, visible: t > 0.63 || t < 0.04 };
}

/** One deterministic star per index, so the same night sky comes back each night. */
export function starField(count) {
  const stars = [];
  let seed = 20261130;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let index = 0; index < count; index += 1) {
    stars.push({ x: next() * 1280, y: next() * 250, r: 0.5 + next() * 1.3, twinkle: next() * Math.PI * 2 });
  }
  return stars;
}

function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function mixRgb(a, b, k) {
  return { r: a.r + (b.r - a.r) * k, g: a.g + (b.g - a.g) * k, b: a.b + (b.b - a.b) * k };
}

function css(rgb, alpha = 1) {
  return `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${alpha})`;
}

/** The sky's palette at a moment: top and horizon colours, the sun's disc and its haze. */
export function skyPalette(timeOfDay) {
  const t = wrap01(timeOfDay);
  let first = SKY_KEYS[0];
  let second = SKY_KEYS[SKY_KEYS.length - 1];
  for (let index = 0; index < SKY_KEYS.length - 1; index += 1) {
    if (t >= SKY_KEYS[index].at && t <= SKY_KEYS[index + 1].at) {
      first = SKY_KEYS[index];
      second = SKY_KEYS[index + 1];
      break;
    }
  }
  const span = second.at - first.at || 1;
  const k = clamp01((t - first.at) / span);
  const glow = { r: 0, g: 0, b: 0 };
  return {
    top: css(mixRgb(hexToRgb(first.top), hexToRgb(second.top), k)),
    low: css(mixRgb(hexToRgb(first.low), hexToRgb(second.low), k)),
    sun: css(mixRgb(hexToRgb(first.sun), hexToRgb(second.sun), k)),
    haze: first.glow,
    glow,
    key: k,
  };
}

export function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}
