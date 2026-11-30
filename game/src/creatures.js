// Emberfall Isle — Dusk Wolf AI: stalk, chase, avoid fire, chew palisades, bite.
import { FIELD, WOLF, CRAFT } from './config.js';

export function spawnWolves(state, count) {
  const p = state.player;
  for (let i = 0; i < count; i++) {
    const edge = Math.floor(state.random() * 4);
    let x;
    let y;
    if (edge === 0) { x = state.random() * FIELD.width; y = 40; }
    else if (edge === 1) { x = state.random() * FIELD.width; y = FIELD.height - 40; }
    else if (edge === 2) { x = 40; y = state.random() * FIELD.height; }
    else { x = FIELD.width - 40; y = state.random() * FIELD.height; }
    // Never spawn on top of the player.
    if (Math.hypot(x - p.x, y - p.y) < 500) { x = FIELD.width - x; y = FIELD.height - y; }
    state.wolves.push({
      x, y,
      hp: WOLF.hp,
      state: 'stalk',
      target: null,
      biteTimer: 0,
      chewTimer: 0,
      seed: state.random(),
    });
  }
}

function fireAt(state, x, y) {
  for (const s of state.structures) {
    if (s.kind === 'campfire' && Math.hypot(s.x - x, s.y - y) < WOLF.fireAvoidRadius) return s;
  }
  return null;
}

export function stepWolves(state, dt) {
  const p = state.player;
  const rainSlow = state.raining ? 0.85 : 1;
  for (const w of state.wolves) {
    if (w.biteTimer > 0) w.biteTimer -= dt;
    if (w.chewTimer > 0) w.chewTimer -= dt;
    const dist = Math.hypot(p.x - w.x, p.y - w.y);
    const speed = (state.isNight ? WOLF.nightSpeed : WOLF.speed) * rainSlow;

    // A palisade between wolf and player gets chewed first.
    let wall = null;
    for (const s of state.structures) {
      if (s.kind !== 'palisade') continue;
      const dWolf = Math.hypot(s.x - w.x, s.y - w.y);
      const dPlayer = Math.hypot(s.x - p.x, s.y - p.y);
      if (dWolf < 46 && dPlayer < 220) wall = s;
    }
    if (wall) {
      w.state = 'attack';
      w.target = wall;
      if (w.chewTimer <= 0) {
        wall.hp -= WOLF.chewDamage;
        w.chewTimer = 0.5;
        if (wall.hp <= 0) {
          state.structures = state.structures.filter((s) => s !== wall);
          state.message = 'A palisade was chewed through!';
          state.messageTime = 2;
        }
      }
      continue;
    }

    const fire = fireAt(state, w.x, w.y);
    if (fire && dist > 60) {
      // Circle the firelight edge, never entering it.
      w.state = 'stalk';
      const ang = Math.atan2(w.y - fire.y, w.x - fire.x) + dt * 0.5;
      const r = WOLF.fireAvoidRadius + 12;
      const tx = fire.x + Math.cos(ang) * r;
      const ty = fire.y + Math.sin(ang) * r;
      const d = Math.hypot(tx - w.x, ty - w.y) || 1;
      w.x += ((tx - w.x) / d) * speed * 0.6 * dt;
      w.y += ((ty - w.y) / d) * speed * 0.6 * dt;
      continue;
    }

    if (dist > 34) {
      w.state = dist < 420 ? 'chase' : 'stalk';
      const d = dist || 1;
      w.x += ((p.x - w.x) / d) * speed * dt;
      w.y += ((p.y - w.y) / d) * speed * dt;
    } else {
      w.state = 'attack';
      if (w.biteTimer <= 0) {
        p.hp -= WOLF.biteDamage;
        w.biteTimer = WOLF.biteCooldown;
        state.message = 'A wolf bites! -15 health';
        state.messageTime = 1.5;
      }
    }
    w.x = Math.max(20, Math.min(FIELD.width - 20, w.x));
    w.y = Math.max(20, Math.min(FIELD.height - 20, w.y));
  }
  // Torch keeps a single close wolf at bay.
  if (p.hasTorch) {
    for (const w of state.wolves) {
      if (Math.hypot(w.x - p.x, w.y - p.y) < 90 && w.state === 'attack') w.state = 'stalk';
    }
  }
}
