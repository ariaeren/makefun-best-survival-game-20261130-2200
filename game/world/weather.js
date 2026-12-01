// The moor's weather: a slow, lawful cycle of still air and squalls. Pure functions of the clock,
// so a scene can say what hour it is and the rain follows from that.

import { wrap01 } from './daynight.js';

/** How hard it rains: 0 in still air, rising to 1 at the heart of a squall. */
export function squallAt(day, timeOfDay) {
  // One continuous phase in day units, so a squall never snaps on or off at midnight.
  const phase = wrap01((day + timeOfDay) * 0.62);
  const into = wrap01(phase - SQUALL_START);
  if (into > SQUALL_WIDTH) return 0;
  const u = into / SQUALL_WIDTH;
  return Math.sin(Math.PI * u) ** 1.2;
}

// The window the squall keeps, in day units: its start and its width.
const SQUALL_START = 0.19;
const SQUALL_WIDTH = 0.12;
