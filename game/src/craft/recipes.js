// The workshop: every thing the lamplighter can make, what it costs, and what it does about the
// dark. Gathering is only worth the walk when it turns into a spear, a fire or a roof.

export const RECIPES = [
  {
    id: 'torch',
    name: 'Reed torch',
    costs: { reed: 1, wood: 1 },
    makes: 'torch',
    count: 1,
    hint: 'a moving light; hounds keep their distance',
  },
  {
    id: 'spear',
    name: 'Flint spear',
    costs: { wood: 1, flint: 1 },
    makes: 'spear',
    count: 1,
    hint: 'a long reach for the night',
  },
  {
    id: 'ration',
    name: 'Dried rations',
    costs: { cap: 2, reed: 1 },
    makes: 'ration',
    count: 1,
    hint: 'keeps hunger off through a long night',
  },
  {
    id: 'campfire',
    name: 'Campfire',
    costs: { wood: 3, flint: 2 },
    makes: 'campfire',
    count: 1,
    hint: 'light, warmth, and a wall of fire hounds fear',
  },
  {
    id: 'fence',
    name: 'Stake fence',
    costs: { wood: 2, reed: 2 },
    makes: 'fence',
    count: 1,
    hint: 'a breakwater against a lunge',
  },
  {
    id: 'leanto',
    name: 'Lean-to shelter',
    costs: { wood: 5, reed: 3, flint: 1 },
    makes: 'leanto',
    count: 1,
    hint: 'rest until first light with a roof overhead',
  },
];

export function recipeById(id) {
  return RECIPES.find((recipe) => recipe.id === id) ?? null;
}

/** Can the satchel pay for this recipe? */
export function canCraft(recipe, bag) {
  return Object.entries(recipe.costs).every(([item, need]) => countItem(bag, item) >= need);
}

/** The cost, written for the HUD: "wood 3 · flint 2". */
export function costLine(recipe) {
  return Object.entries(recipe.costs).map(([item, need]) => `${item} ${need}`).join(' · ');
}

function countItem(bag, item) {
  let total = 0;
  for (const slot of bag.slots) if (slot !== null && slot.item === item) total += slot.count;
  return total;
}
