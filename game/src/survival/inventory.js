// The lamplighter's satchel: eight slots in one row, each holding one kind of thing, with the
// counts the HUD prints and the one the cursor picks up.

import { ITEM_KINDS } from '../config.js';

export const SLOT_COUNT = 8;

export function makeInventory(starting) {
  const slots = new Array(SLOT_COUNT).fill(null);
  const bag = { slots, selected: 0 };
  for (const entry of starting ?? []) addItem(bag, entry.item, entry.count);
  return bag;
}

/** The slot index holding `item`, or -1. */
export function slotOf(bag, item) {
  return bag.slots.findIndex((slot) => slot !== null && slot.item === item);
}

export function itemCount(bag, item) {
  const index = slotOf(bag, item);
  return index < 0 ? 0 : bag.slots[index].count;
}

/** Add `count` of an item, filling the slot that holds it or the first empty one. False when full. */
export function addItem(bag, item, count = 1) {
  const existing = slotOf(bag, item);
  if (existing >= 0) {
    bag.slots[existing].count += count;
    return true;
  }
  const empty = bag.slots.indexOf(null);
  if (empty < 0) return false;
  bag.slots[empty] = { item, count };
  return true;
}

export function removeItem(bag, item, count = 1) {
  const index = slotOf(bag, item);
  if (index < 0) return false;
  const slot = bag.slots[index];
  if (slot.count < count) return false;
  slot.count -= count;
  if (slot.count <= 0) bag.slots[index] = null;
  return true;
}

/** What the selected slot holds, or null. */
export function heldItem(bag) {
  return bag.slots[bag.selected] ?? null;
}

export function labelOf(item) {
  return ITEM_KINDS[item]?.name ?? item;
}

export function shortOf(item) {
  return ITEM_KINDS[item]?.short ?? item;
}

/** The first free slot, or -1. */
export function freeSlot(bag) {
  return bag.slots.indexOf(null);
}
