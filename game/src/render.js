// Emberfall Isle — canvas drawing: world, entities, lighting, HUD. Same art in both.
import { FIELD, DAY, CRAFT } from './config.js';
import { RECIPES, canAfford } from './survival.js';

function skyTint(state) {
  const f = (state.time % state.dayLength) / state.dayLength;
  if (f < DAY.dayEnd) return { dark: 0, hue: 'day' };
  if (f < DAY.duskEnd) return { dark: 0.28, hue: 'dusk' };
  if (f < DAY.nightEnd) return { dark: 0.62, hue: 'night' };
  return { dark: 0.12, hue: 'dawn' };
}

function drawTree(ctx, x, y, flash) {
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 4, y - 6, 8, 22);
  ctx.fillStyle = flash ? '#3f7a34' : '#2e6b2a';
  ctx.beginPath();
  ctx.moveTo(x, y - 52);
  ctx.lineTo(x - 22, y - 8);
  ctx.lineTo(x + 22, y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? '#57a047' : '#3c8a37';
  ctx.beginPath();
  ctx.moveTo(x, y - 66);
  ctx.lineTo(x - 16, y - 30);
  ctx.lineTo(x + 16, y - 30);
  ctx.closePath();
  ctx.fill();
}

function drawRock(ctx, x, y) {
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 8);
  ctx.lineTo(x - 12, y - 12);
  ctx.lineTo(x + 8, y - 16);
  ctx.lineTo(x + 18, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b9b9c0';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 8);
  ctx.lineTo(x + 2, y - 14);
  ctx.lineTo(x + 10, y - 4);
  ctx.lineTo(x - 2, y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, x, y) {
  ctx.fillStyle = '#2f7a33';
  ctx.beginPath();
  ctx.arc(x, y - 4, 18, 0, Math.PI * 2);
  ctx.arc(x - 12, y + 4, 12, 0, Math.PI * 2);
  ctx.arc(x + 12, y + 4, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2455a';
  for (const [ox, oy] of [[-8, -8], [6, -12], [10, 0], [-2, 2]]) {
    ctx.beginPath();
    ctx.arc(x + ox, y + oy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrassTuft(ctx, x, y) {
  ctx.strokeStyle = '#4c9a3f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x - 8, y - 12);
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 14);
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + 8, y - 11);
  ctx.stroke();
}

function drawWolf(ctx, w, t) {
  const bob = Math.sin(t * 6 + w.seed * 9) * 2;
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.ellipse(w.x, w.y + bob, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const dir = w.x < 1280 ? 1 : -1;
  ctx.beginPath();
  ctx.arc(w.x + dir * 24, w.y - 8 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w.x + dir * 18, w.y - 16 + bob);
  ctx.lineTo(w.x + dir * 22, w.y - 28 + bob);
  ctx.lineTo(w.x + dir * 26, w.y - 16 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(w.x + dir * 28, w.y - 10 + bob, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8ccd6';
  ctx.fillRect(w.x - 22, w.y + 6 + bob, 5, 8);
  ctx.fillRect(w.x + 16, w.y + 6 + bob, 5, 8);
}

function drawPlayer(ctx, p, t) {
  const bob = Math.sin(t * 8) * 1.5;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body (Ash, the forager — burnt-orange cloak)
  ctx.fillStyle = '#c65a1e';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 22 + bob);
  ctx.lineTo(p.x - 14, p.y + 12);
  ctx.lineTo(p.x + 14, p.y + 12);
  ctx.closePath();
  ctx.fill();
  // Head + hood
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 24 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a3d12';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 26 + bob, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  // Axe in hand when owned
  if (p.hasAxe) {
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + 12 * p.facing, p.y - 6 + bob);
    ctx.lineTo(p.x + 20 * p.facing, p.y - 22 + bob);
    ctx.stroke();
    ctx.fillStyle = '#b9b9c0';
    ctx.beginPath();
    ctx.moveTo(p.x + 20 * p.facing, p.y - 24 + bob);
    ctx.lineTo(p.x + 30 * p.facing, p.y - 18 + bob);
    ctx.lineTo(p.x + 20 * p.facing, p.y - 12 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Torch glow in hand
  if (p.hasTorch) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(p.x - 14 * p.facing, p.y - 8 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Name tag
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Ash', p.x, p.y - 42 + bob);
}

function drawCampfire(ctx, s, t) {
  const flick = Math.sin(t * 9 + s.x) * 3 + Math.sin(t * 13) * 2;
  ctx.fillStyle = '#7a7a80';
  ctx.beginPath();
  ctx.arc(s.x, s.y + 6, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d5d63';
  ctx.beginPath();
  ctx.arc(s.x - 8, s.y + 8, 8, 0, Math.PI * 2);
  ctx.arc(s.x + 9, s.y + 8, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath();
  ctx.moveTo(s.x - 10, s.y + 4);
  ctx.lineTo(s.x, s.y - 26 - flick);
  ctx.lineTo(s.x + 10, s.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(s.x - 6, s.y + 4);
  ctx.lineTo(s.x, s.y - 16 - flick);
  ctx.lineTo(s.x + 6, s.y + 4);
  ctx.closePath();
  ctx.fill();
}

function drawPalisade(ctx, s) {
  ctx.fillStyle = '#7a5230';
  for (let i = -1; i <= 1; i++) {
    const x = s.x + i * 14;
    ctx.beginPath();
    ctx.moveTo(x - 6, s.y + 16);
    ctx.lineTo(x - 6, s.y - 14);
    ctx.lineTo(x, s.y - 22);
    ctx.lineTo(x + 6, s.y - 14);
    ctx.lineTo(x + 6, s.y + 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(s.x - 22, s.y - 4, 44, 5);
  // Damage cracks when chewed
  if (s.hp < 40) {
    ctx.strokeStyle = '#2e1c0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x - 10, s.y - 18);
    ctx.lineTo(s.x - 4, s.y + 2);
    ctx.lineTo(s.x - 12, s.y + 14);
    ctx.stroke();
  }
}

export function render(ctx, state, camera) {
  const W = FIELD.viewWidth;
  const H = FIELD.viewHeight;
  const t = state.time;
  const tint = skyTint(state);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.translate(-camera.x, -camera.y);

  // Ground: meadow green, darker at dusk/night handled by the overlay.
  ctx.fillStyle = '#5da24a';
  ctx.fillRect(camera.x - 10, camera.y - 10, W + 20, H + 20);
  // Meadow patches
  ctx.fillStyle = '#54963f';
  const patchSeed = 1234;
  for (let i = 0; i < 40; i++) {
    const px = ((patchSeed * (i + 1) * 7919) % FIELD.width);
    const py = ((patchSeed * (i + 1) * 104729) % FIELD.height);
    ctx.beginPath();
    ctx.ellipse(px, py, 60 + (i % 5) * 18, 30 + (i % 3) * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pond
  ctx.fillStyle = '#3f8fbf';
  ctx.beginPath();
  ctx.ellipse(FIELD.pondX, FIELD.pondY, FIELD.pondRX, FIELD.pondRY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6fb7dd';
  ctx.beginPath();
  ctx.ellipse(FIELD.pondX - 30, FIELD.pondY - 20, 90, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8f4fa';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Emberfall Pond', FIELD.pondX, FIELD.pondY + 4);

  // Resources (sorted roughly by y for depth)
  const drawables = state.resources.filter((r) => r.active);
  for (const r of drawables) {
    if (r.x < camera.x - 80 || r.x > camera.x + W + 80 || r.y < camera.y - 90 || r.y > camera.y + H + 80) continue;
    const flash = state.chopFlash > 0 && state.gatherFlash && Math.hypot(state.gatherFlash.x - r.x, state.gatherFlash.y - r.y) < 5;
    if (r.kind === 'tree') drawTree(ctx, r.x, r.y, flash);
    else if (r.kind === 'rock') drawRock(ctx, r.x, r.y);
    else if (r.kind === 'bush') drawBush(ctx, r.x, r.y);
    else drawGrassTuft(ctx, r.x, r.y);
    if (r.amount <= 2 && r.kind !== 'grass') {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.fillText(`${r.amount} left`, r.x, r.y - 70);
    }
  }

  // Structures
  for (const s of state.structures) {
    if (s.kind === 'campfire') drawCampfire(ctx, s, t);
    else drawPalisade(ctx, s);
  }

  // Wolves, then the player on top.
  for (const w of state.wolves) drawWolf(ctx, w, t);
  drawPlayer(ctx, state.player, t);

  // Gather flash label
  if (state.gatherFlash) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.gatherFlash.label, state.gatherFlash.x, state.gatherFlash.y - 70);
  }

  // Rain streaks (world space)
  if (state.raining) {
    ctx.strokeStyle = 'rgba(180,200,230,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const d of state.rainDrops) {
      if (d.x < camera.x - 20 || d.x > camera.x + W + 20 || d.y < camera.y - 20 || d.y > camera.y + H + 20) continue;
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 6, d.y + 16);
    }
    ctx.stroke();
  }
  ctx.restore();

  // ---- Lighting overlay (screen space) ----
  if (tint.hue === 'dusk') {
    ctx.fillStyle = 'rgba(255,110,40,0.10)';
    ctx.fillRect(0, 0, W, H);
  }
  if (tint.dark > 0) {
    ctx.fillStyle = tint.hue === 'night' ? `rgba(8,12,40,${tint.dark})` : `rgba(20,16,60,${tint.dark})`;
    ctx.fillRect(0, 0, W, H);
    // Stars at night
    if (tint.hue === 'night') {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 70; i++) {
        const sx = (i * 173) % W;
        const sy = (i * 97) % 260;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
        ctx.globalAlpha = tw;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
      // Moon, clear of the title block at the top-right.
      ctx.fillStyle = '#f4f1de';
      ctx.beginPath();
      ctx.arc(W - 260, 84, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8d2b0';
      ctx.beginPath();
      ctx.arc(W - 268, 78, 6, 0, Math.PI * 2);
      ctx.arc(W - 250, 92, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Campfire glow cuts through the dark (screen space, punch-out + warm tint).
  for (const s of state.structures) {
    if (s.kind !== 'campfire') continue;
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, CRAFT.campfireLight);
    g.addColorStop(0, 'rgba(255,170,60,0.34)');
    g.addColorStop(0.6, 'rgba(255,140,40,0.12)');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, CRAFT.campfireLight, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.player.hasTorch) {
    const p = state.player;
    const g = ctx.createRadialGradient(p.x - camera.x, p.y - camera.y, 8, p.x - camera.x, p.y - camera.y, 110);
    g.addColorStop(0, 'rgba(255,190,90,0.25)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, 110, 0, Math.PI * 2);
    ctx.fill();
  }
  // At night, a soft warm halo keeps Ash readable inside the dark.
  if (state.isNight) {
    const p = state.player;
    const g = ctx.createRadialGradient(p.x - camera.x, p.y - camera.y, 6, p.x - camera.x, p.y - camera.y, 95);
    g.addColorStop(0, 'rgba(255,200,120,0.30)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, 95, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dusk sun low on the horizon
  if (tint.hue === 'dusk') {
    ctx.fillStyle = '#ff7a2a';
    ctx.beginPath();
    ctx.arc(150, 120, 30, 0, Math.PI * 2);
    ctx.fill();
  }
  if (tint.hue === 'dawn') {
    ctx.fillStyle = 'rgba(255,200,120,0.12)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(150, 110, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.raining) {
    ctx.fillStyle = 'rgba(120,140,180,0.08)';
    ctx.fillRect(0, 0, W, H);
  }
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#333';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, w * Math.max(0, Math.min(1, frac))), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

export function drawHUD(ctx, state) {
  const W = FIELD.viewWidth;
  const H = FIELD.viewHeight;
  const p = state.player;
  ctx.textAlign = 'left';
  // Top-left: health + hunger
  bar(ctx, 16, 14, 220, 18, p.hp / 100, '#d43a2f', `♥ ${Math.ceil(p.hp)}`);
  bar(ctx, 16, 38, 220, 18, p.hunger / 100, '#e8912d', `🍇 ${Math.ceil(p.hunger)}`);
  // Top-center: sun/moon dial + night counter
  const f = (state.time % state.dayLength) / state.dayLength;
  const cx = W / 2;
  const cy = 30;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();
  const ang = -Math.PI / 2 + f * Math.PI * 2;
  const dx = cx + Math.cos(ang) * 17;
  const dy = cy + Math.sin(ang) * 17;
  ctx.fillStyle = state.isNight ? '#f4f1de' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(dx, dy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  const phaseName = state.phase.charAt(0).toUpperCase() + state.phase.slice(1);
  ctx.fillText(`${phaseName}  •  Night ${state.night}  •  Score ${state.score}`, cx, 72);
  // Top-right: title
  ctx.textAlign = 'right';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('EMBERFALL ISLE', W - 16, 30);
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Survive the nights', W - 16, 50);

  // Bottom-left: inventory
  const inv = state.inventory;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(16, H - 52, 400, 36);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`🪵 Wood ${inv.wood}   🪨 Stone ${inv.stone}   🍇 Berry ${inv.berry}   🌾 Fiber ${inv.fiber}`, 26, H - 28);

  // Bottom-right: craft buttons with costs
  let bx = W - 16;
  const bw = 148;
  const bh = 30;
  ctx.font = 'bold 13px Georgia, serif';
  for (let i = RECIPES.length - 1; i >= 0; i--) {
    const r = RECIPES[i];
    const y = H - 16 - (RECIPES.length - i) * (bh + 6);
    const afford = canAfford(state, r);
    ctx.fillStyle = afford ? 'rgba(40,90,50,0.85)' : 'rgba(60,60,60,0.8)';
    ctx.fillRect(bx - bw, y, bw, bh);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - bw, y, bw, bh);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    const cost = Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
    ctx.fillText(`[${i + 1}] ${r.name}`, bx - bw + 8, y + 13);
    ctx.font = '11px Georgia, serif';
    ctx.fillText(cost, bx - bw + 8, y + 25);
    ctx.font = 'bold 13px Georgia, serif';
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Click: gather / attack   Space: eat berry   P: pause', W - 16, H - 16 - RECIPES.length * 36 - 8);

  // Message line
  if (state.message) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(state.message, W / 2, H - 64);
  }
  // Dawn banner
  if (state.banner) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, H / 2 - 70, W, 110);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, W / 2, H / 2 - 18);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(`Score ${state.score}  •  The isle is quiet — for now`, W / 2, H / 2 + 18);
  }
}
