// Emberfall Isle — health, hunger, crafting, eating.
import { DAY, CRAFT } from './config.js';

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 } },
  { id: 'axe', name: 'Stone Axe', cost: { wood: 3, stone: 2 } },
  { id: 'palisade', name: 'Palisade', cost: { wood: 8 } },
  { id: 'torch', name: 'Torch', cost: { wood: 2, fiber: 1 } },
];

export function canAfford(state, recipe) {
  for (const [k, v] of Object.entries(recipe.cost)) {
    if ((state.inventory[k] ?? 0) < v) return false;
  }
  return true;
}

export function craft(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (!canAfford(state, recipe)) return false;
  for (const [k, v] of Object.entries(recipe.cost)) state.inventory[k] -= v;
  const p = state.player;
  if (recipeId === 'campfire') {
    state.structures.push({ kind: 'campfire', x: p.x + 70 * p.facing, y: p.y + 30, hp: 999 });
    state.message = 'Campfire built — wolves fear its light';
  } else if (recipeId === 'axe') {
    p.hasAxe = true;
    state.message = 'Stone Axe crafted — chop twice as fast';
  } else if (recipeId === 'palisade') {
    state.structures.push({ kind: 'palisade', x: p.x + 64 * p.facing, y: p.y, hp: CRAFT.palisadeHp });
    state.message = 'Palisade raised — it will hold the wolves';
  } else if (recipeId === 'torch') {
    p.hasTorch = true;
    state.message = 'Torch lit — a small light that keeps one wolf at bay';
  }
  state.messageTime = 2.5;
  state.score += 15;
  return true;
}

export function eatBerry(state) {
  if ((state.inventory.berry ?? 0) <= 0) return false;
  if (state.player.hunger >= 100) return false;
  state.inventory.berry -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 30);
  state.message = 'Ate a berry (+30 hunger)';
  state.messageTime = 1.5;
  return true;
}

export function applyHunger(state, dt) {
  const rate = state.isNight ? DAY.nightHungerPerSecond : DAY.hungerPerSecond;
  state.player.hunger -= rate * dt;
  if (state.player.hunger <= 0) {
    state.player.hunger = 0;
    state.player.hp -= DAY.starvePerSecond * dt;
  }
}
