// Emberfall Isle — deterministic screenshot poses (?shot=<name>&seed=7).
import { FIELD, CRAFT } from './config.js';

function placeNear(state, kind, px, py, amount) {
  const res = state.resources.find((r) => r.kind === kind && r.active);
  if (res) {
    res.x = px;
    res.y = py;
    res.amount = amount;
  }
  return res;
}

function buildCampfire(state, x, y) {
  state.structures.push({ kind: 'campfire', x, y, hp: 999 });
}

export function applyShot(state, name) {
  const p = state.player;
  state.banner = null;
  state.message = '';
  state.raining = false;
  state.wolves = [];
  state.structures = [];
  if (name === 'day') {
    // Midday: Ash chopping a tree, campfire built, berry bush nearby, full HUD.
    state.time = state.dayLength * 0.22;
    state.phase = 'day';
    state.isNight = false;
    state.night = 0;
    p.x = 1280;
    p.y = 720;
    p.hp = 96;
    p.hunger = 82;
    p.hasAxe = true;
    p.hasTorch = false;
    state.inventory = { wood: 6, stone: 4, berry: 3, fiber: 2 };
    placeNear(state, 'tree', 1360, 660, 5);
    placeNear(state, 'bush', 1150, 800, 4);
    placeNear(state, 'rock', 1420, 820, 5);
    buildCampfire(state, 1180, 640);
    state.score = 34;
    state.message = '';
    state.messageTime = 0;
    state.gatherFlash = { x: 1360, y: 660, t: 99, label: '+2 Wood' };
    state.chopFlash = 0.12;
  } else if (name === 'night') {
    // Night: three Dusk Wolves circling the campfire light, Ash safe inside the glow.
    state.time = state.dayLength * 0.78;
    state.phase = 'night';
    state.isNight = true;
    state.night = 1;
    p.x = 1280;
    p.y = 720;
    p.hp = 82;
    p.hunger = 64;
    p.hasAxe = true;
    p.hasTorch = true;
    state.inventory = { wood: 9, stone: 6, berry: 2, fiber: 4 };
    buildCampfire(state, 1200, 780);
    const fireR = 182;
    const angles = [0.4, 2.4, 4.4];
    state.wolves = angles.map((a, i) => ({
      x: 1200 + Math.cos(a) * fireR,
      y: 780 + Math.sin(a) * fireR * 0.8,
      hp: 60,
      state: 'stalk',
      target: null,
      biteTimer: 0,
      chewTimer: 0,
      seed: 0.2 + i * 0.3,
    }));
    state.score = 148;
    state.message = 'Night falls — wolves stir!';
    state.messageTime = 99;
  } else if (name === 'craft') {
    // Dusk: raising a palisade as the sun drops, a wolf silhouette far off.
    state.time = state.dayLength * 0.60;
    state.phase = 'dusk';
    state.isNight = false;
    state.night = 0;
    p.x = 1280;
    p.y = 720;
    p.hp = 100;
    p.hunger = 74;
    p.hasAxe = true;
    p.hasTorch = false;
    state.inventory = { wood: 2, stone: 5, berry: 4, fiber: 3 };
    placeNear(state, 'tree', 1180, 620, 4);
    buildCampfire(state, 1400, 780);
    state.structures.push({ kind: 'palisade', x: 1344, y: 720, hp: CRAFT.palisadeHp });
    state.wolves = [{
      x: 1650, y: 560, hp: 60, state: 'stalk', target: null,
      biteTimer: 0, chewTimer: 0, seed: 0.7,
    }];
    state.score = 96;
    state.message = 'Palisade raised — it will hold the wolves';
    state.messageTime = 99;
  } else if (name === 'dawn') {
    // Dawn after Night 1: banner, score, rain clearing.
    state.time = state.dayLength * 0.97;
    state.phase = 'dawn';
    state.isNight = false;
    state.night = 1;
    p.x = 1280;
    p.y = 720;
    p.hp = 88;
    p.hunger = 58;
    p.hasAxe = true;
    p.hasTorch = true;
    state.inventory = { wood: 4, stone: 3, berry: 1, fiber: 2 };
    buildCampfire(state, 1200, 660);
    state.structures.push({ kind: 'palisade', x: 1344, y: 700, hp: 42 });
    state.banner = 'Night 1 Survived';
    state.score = 210;
    state.raining = true;
    state.rainDrops = [];
    for (let i = 0; i < 60; i++) {
      state.rainDrops.push({ x: (i * 173) % FIELD.width, y: (i * 97) % FIELD.height, s: 600 });
    }
    state.message = '';
  }
  return state;
}
