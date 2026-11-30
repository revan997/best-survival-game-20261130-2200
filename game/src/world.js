// Emberfall Isle — world state and rules. No drawing, no browser, no DOM.
import { FIELD, PLAYER, DAY, GATHER, WOLF } from './config.js';
import { applyHunger } from './survival.js';
import { stepWolves, spawnWolves } from './creatures.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_GRASS = 'grass';
export const KIND_WOLF = 'wolf';
export const KIND_FIRE = 'campfire';
export const KIND_WALL = 'palisade';

export const EVENT_GATHER = 1;
export const EVENT_CRAFT = 2;
export const EVENT_HIT = 4;
export const EVENT_EAT = 8;
export const EVENT_NIGHT = 16;
export const EVENT_DAWN = 32;
export const EVENT_OVER = 64;

function scatter(random, kind, count, amount, margin) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = margin + random() * (FIELD.width - margin * 2);
    const y = margin + random() * (FIELD.height - margin * 2);
    // Keep the pond clear of resources.
    const dx = (x - FIELD.pondX) / FIELD.pondRX;
    const dy = (y - FIELD.pondY) / FIELD.pondRY;
    if (dx * dx + dy * dy < 1.3) continue;
    out.push({ kind, x, y, amount, active: true });
  }
  return out;
}

export function createWorld(random) {
  const seed = 7;
  const resources = [
    ...scatter(random, KIND_TREE, FIELD.treeCount, GATHER.treeAmount, 60),
    ...scatter(random, KIND_ROCK, FIELD.rockCount, GATHER.rockAmount, 60),
    ...scatter(random, KIND_BUSH, FIELD.bushCount, GATHER.bushAmount, 60),
    ...scatter(random, KIND_GRASS, FIELD.grassCount, GATHER.grassAmount, 40),
  ];
  return {
    random,
    seed,
    time: 0,
    dayLength: DAY.length,
    isNight: false,
    night: 0,
    player: {
      x: PLAYER.startX,
      y: PLAYER.startY,
      width: 32,
      height: 32,
      hp: 100,
      hunger: 100,
      hasAxe: false,
      hasTorch: false,
      facing: 1,
    },
    inventory: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    resources,
    wolves: [],
    structures: [],
    score: 0,
    over: false,
    // Extras the renderer and shot poses use (core shape above is untouched).
    raining: false,
    rainDrops: [],
    banner: null,
    message: '',
    messageTime: 0,
    phase: 'day',
    chopFlash: 0,
    gatherFlash: null,
  };
}

function cycleFraction(state) {
  return (state.time % state.dayLength) / state.dayLength;
}

export function phaseOf(state) {
  const f = cycleFraction(state);
  if (f < DAY.dayEnd) return 'day';
  if (f < DAY.duskEnd) return 'dusk';
  if (f < DAY.nightEnd) return 'night';
  return 'dawn';
}

function nearestResource(state, wx, wy, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const r of state.resources) {
    if (!r.active || r.amount <= 0) continue;
    const d = Math.hypot(r.x - wx, r.y - wy);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

function nearestWolf(state, wx, wy, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const w of state.wolves) {
    const d = Math.hypot(w.x - wx, w.y - wy);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

export function gatherAt(state, wx, wy) {
  const p = state.player;
  const wolf = nearestWolf(state, wx, wy, PLAYER.reach);
  if (wolf) {
    wolf.hp -= PLAYER.attackDamage;
    state.chopFlash = 0.15;
    if (wolf.hp <= 0) {
      state.wolves = state.wolves.filter((w) => w !== wolf);
      state.score += 25;
      state.message = 'Wolf driven off! +25';
      state.messageTime = 2;
    } else {
      state.message = 'You strike the wolf!';
      state.messageTime = 1.2;
    }
    return EVENT_HIT;
  }
  const res = nearestResource(state, wx, wy, PLAYER.gatherRange);
  if (!res) return 0;
  const mult = p.hasAxe && res.kind === KIND_TREE ? GATHER.axeMultiplier : 1;
  let gained = 0;
  let label = '';
  if (res.kind === KIND_TREE) {
    gained = GATHER.woodPerChop * mult;
    state.inventory.wood += gained;
    label = `+${gained} Wood`;
  } else if (res.kind === KIND_ROCK) {
    gained = GATHER.stonePerMine;
    state.inventory.stone += gained;
    label = `+${gained} Stone`;
  } else if (res.kind === KIND_BUSH) {
    gained = GATHER.berryPerPick;
    state.inventory.berry += gained;
    label = `+${gained} Berry`;
  } else {
    gained = GATHER.fiberPerCut;
    state.inventory.fiber += gained;
    label = `+${gained} Fiber`;
  }
  res.amount -= 1;
  if (res.amount <= 0) res.active = false;
  state.score += 2;
  state.message = label;
  state.messageTime = 1.2;
  state.gatherFlash = { x: res.x, y: res.y, t: 0.4, label };
  state.chopFlash = 0.12;
  return EVENT_GATHER;
}

export function stepWorld(state, input, dt) {
  if (state.over) return 0;
  let events = 0;
  const prevPhase = state.phase;
  state.time += dt;
  state.phase = phaseOf(state);
  const wasNight = state.isNight;
  state.isNight = state.phase === 'night';

  if (state.phase === 'night' && !wasNight) {
    state.night += 1;
    spawnWolves(state, WOLF.spawnPerNight + Math.min(2, state.night - 1));
    state.message = 'Night falls — wolves stir!';
    state.messageTime = 3;
    events |= EVENT_NIGHT;
  }
  if (state.phase === 'dawn' && prevPhase === 'night') {
    state.score += 100;
    state.banner = `Night ${state.night} Survived`;
    state.message = '';
    events |= EVENT_DAWN;
  }
  if (state.phase === 'day' && prevPhase === 'dawn') state.banner = null;

  // Weather: occasional rain, clears on its own.
  if (!state.raining && state.random() < DAY.rainChance * dt * 60) {
    state.raining = true;
  } else if (state.raining && state.random() < 0.004 * dt * 60) {
    state.raining = false;
  }
  if (state.raining) {
    if (state.rainDrops.length < 90) {
      state.rainDrops.push({
        x: state.random() * FIELD.width,
        y: state.random() * FIELD.height,
        s: 500 + state.random() * 300,
      });
    }
    for (const d of state.rainDrops) {
      d.y += d.s * dt;
      d.x -= 60 * dt;
      if (d.y > FIELD.height) {
        d.y = -10;
        d.x = state.random() * FIELD.width;
      }
    }
  }

  // Movement from input keys.
  const p = state.player;
  let mx = 0;
  let my = 0;
  const keys = input && input.keys ? input.keys : new Set();
  if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * PLAYER.speed * dt;
    p.y += (my / len) * PLAYER.speed * dt;
    if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
    p.x = Math.max(30, Math.min(FIELD.width - 30, p.x));
    p.y = Math.max(30, Math.min(FIELD.height - 30, p.y));
  }

  // Mouse click: gather / chop / mine / attack nearest in range.
  if (input && typeof input.consumeClick === 'function') {
    const click = input.consumeClick();
    if (click) events |= gatherAt(state, click.x, click.y);
  }

  applyHunger(state, dt);
  stepWolves(state, dt);
  if (state.chopFlash > 0) state.chopFlash -= dt;
  if (state.gatherFlash) {
    state.gatherFlash.t -= dt;
    if (state.gatherFlash.t <= 0) state.gatherFlash = null;
  }
  if (state.messageTime > 0) state.messageTime -= dt;
  if (state.messageTime <= 0) state.message = '';

  // Campfire warmth: slow healing while standing in the glow at night.
  if (state.isNight) {
    for (const s of state.structures) {
      if (s.kind === KIND_FIRE && Math.hypot(s.x - p.x, s.y - p.y) < 150) {
        p.hp = Math.min(100, p.hp + 1.5 * dt);
      }
    }
  }

  if (p.hp <= 0) {
    p.hp = 0;
    state.over = true;
    events |= EVENT_OVER;
  }
  return events;
}
