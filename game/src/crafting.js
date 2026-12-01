// Inventory and crafting. A small bag of named counts; recipes spend one resource to buy
// safety from another danger (wood for fire against wolves, berries for a meal against
// hunger). No drawing here: the renderer reads the bag, the crafter only says yes or no.
import { RECIPES } from './config.js';

export function createInventory() {
  const bag = { wood: 0, stone: 0, fiber: 0, berry: 0, meal: 0, torch: 0, spear: 0 };
  return {
    bag,
    add(item, count) {
      bag[item] = (bag[item] ?? 0) + count;
    },
    has(item, count) {
      return (bag[item] ?? 0) >= count;
    },
    take(item, count) {
      if (!this.has(item, count)) return false;
      bag[item] -= count;
      return true;
    },
    count(item) {
      return bag[item] ?? 0;
    },
    /** The 7 slots the HUD shows, in order. */
    slots() {
      return ['wood', 'stone', 'fiber', 'berry', 'meal', 'torch', 'spear'];
    },
  };
}

/**
 * Can the recipe be crafted right now? A meal also needs a lit campfire within reach.
 * Returns null when it can, else the reason string the HUD shows.
 */
export function craftBlocker(recipeId, inventory, nearFire) {
  const recipe = RECIPES[recipeId];
  if (!recipe) return 'Unknown recipe.';
  for (const [item, count] of Object.entries(recipe)) {
    if (item === 'label' || item === 'hint') continue;
    if (!inventory.has(item, count)) return `Need ${count} ${item}.`;
  }
  if (recipeId === 'meal' && !nearFire) return 'Needs a campfire near.';
  return null;
}

/** Spend the recipe's costs and grant its product. Returns the recipe id or null. */
export function craft(recipeId, inventory) {
  const recipe = RECIPES[recipeId];
  if (!recipe) return null;
  for (const [item, count] of Object.entries(recipe)) {
    if (item === 'label' || item === 'hint') continue;
    inventory.take(item, count);
  }
  if (recipeId === 'campfire' || recipeId === 'shelter') return recipeId;
  if (recipeId === 'meal') inventory.add('meal', 1);
  else inventory.add(recipeId, 1);
  return recipeId;
}
