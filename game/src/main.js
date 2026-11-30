// Emberfall Isle — game loop + screens (title / play / game-over).
import { FIELD } from './config.js';
import { createSeededRandom } from './random.js';
import { createWorld, stepWorld, EVENT_GATHER, EVENT_HIT, EVENT_CRAFT, EVENT_EAT, EVENT_NIGHT, EVENT_DAWN, EVENT_OVER } from './world.js';
import { craft, eatBerry, RECIPES } from './survival.js';
import { render, drawHUD } from './render.js';
import { createInput } from './input.js';
import { applyShot } from './shots.js';
import { playSound } from './audio.js';

const STEP = 1 / 60;

export function startGame(canvas, seed) {
  const ctx = canvas.getContext('2d');
  const rng = createSeededRandom(seed ?? 7);
  const state = createWorld(rng);
  state.seed = seed ?? 7;
  const input = createInput(canvas);
  let screen = 'title';
  let paused = false;
  let acc = 0;
  let last = performance.now();
  let shotMode = null;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = params.get('seed');
  if (shot) {
    shotMode = shot;
    const s = seedParam ? parseInt(seedParam, 10) : 7;
    const rng2 = createSeededRandom(s);
    const shotState = createWorld(rng2);
    shotState.seed = s;
    applyShot(shotState, shot);
    const camera = cameraFor(shotState);
    render(ctx, shotState, camera);
    drawHUD(ctx, shotState);
    return { state: shotState, screen: 'shot' };
  }

  function cameraFor(s) {
    return {
      x: Math.max(0, Math.min(FIELD.width - FIELD.viewWidth, s.player.x - FIELD.viewWidth / 2)),
      y: Math.max(0, Math.min(FIELD.height - FIELD.viewHeight, s.player.y - FIELD.viewHeight / 2)),
    };
  }

  function drawTitle() {
    ctx.fillStyle = '#1d3a24';
    ctx.fillRect(0, 0, FIELD.viewWidth, FIELD.viewHeight);
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.arc(FIELD.viewWidth / 2, 180, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(FIELD.viewWidth / 2, 180, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERFALL ISLE', FIELD.viewWidth / 2, 300);
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('A lone forager. An island that wakes at night.', FIELD.viewWidth / 2, 340);
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Gather wood, stone, berries and fiber by day.', FIELD.viewWidth / 2, 400);
    ctx.fillText('Craft a campfire before dark — the Dusk Wolves fear its light.', FIELD.viewWidth / 2, 428);
    ctx.fillText('WASD move  •  Click gather / attack  •  1-4 craft  •  Space eat  •  P pause', FIELD.viewWidth / 2, 480);
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('Click to begin', FIELD.viewWidth / 2, 560);
    ctx.fillStyle = '#fff';
    ctx.font = '15px Georgia, serif';
    ctx.fillText('How many nights can Ash survive?', FIELD.viewWidth / 2, 600);
  }

  function drawGameOver() {
    render(ctx, state, cameraFor(state));
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(0, 0, FIELD.viewWidth, FIELD.viewHeight);
    ctx.fillStyle = '#ff5a4a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px Georgia, serif';
    ctx.fillText('THE ISLE CLAIMS ASH', FIELD.viewWidth / 2, 300);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(`Nights survived: ${state.night}    Score: ${state.score}`, FIELD.viewWidth / 2, 360);
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Wood ' + state.inventory.wood + '  •  Stone ' + state.inventory.stone + '  •  Berry ' + state.inventory.berry + '  •  Fiber ' + state.inventory.fiber, FIELD.viewWidth / 2, 400);
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('Press R to try again', FIELD.viewWidth / 2, 470);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (screen === 'title') {
      drawTitle();
      if (input.consumeClick()) {
        screen = 'play';
        playSound('pickup');
      }
      return;
    }
    if (screen === 'over') {
      drawGameOver();
      if (input.keys.has('KeyR')) window.location.reload();
      return;
    }
    if (input.keys.has('KeyP') && !frame._pHeld) {
      paused = !paused;
      frame._pHeld = true;
    }
    if (!input.keys.has('KeyP')) frame._pHeld = false;
    if (paused) {
      render(ctx, state, cameraFor(state));
      drawHUD(ctx, state);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, FIELD.viewWidth, FIELD.viewHeight);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.font = 'bold 44px Georgia, serif';
      ctx.fillText('PAUSED — press P to resume', FIELD.viewWidth / 2, FIELD.viewHeight / 2);
      return;
    }
    // Craft keys + eat, edge-triggered.
    for (let i = 0; i < RECIPES.length; i++) {
      const code = `Digit${i + 1}`;
      if (input.keys.has(code) && !frame[`_c${i}`]) {
        frame[`_c${i}`] = true;
        if (craft(state, RECIPES[i].id)) playSound('craft');
      }
      if (!input.keys.has(code)) frame[`_c${i}`] = false;
    }
    if (input.keys.has('Space') && !frame._space) {
      frame._space = true;
      if (eatBerry(state)) playSound('eat');
    }
    if (!input.keys.has('Space')) frame._space = false;

    acc += dt;
    let events = 0;
    while (acc >= STEP) {
      events |= stepWorld(state, input, STEP);
      acc -= STEP;
    }
    if (events & EVENT_GATHER) playSound('chop');
    if (events & EVENT_HIT) playSound('hurt');
    if (events & EVENT_NIGHT) playSound('growl');
    if (events & EVENT_DAWN) playSound('craft');
    if (events & EVENT_OVER) {
      screen = 'over';
      playSound('hurt');
    }
    render(ctx, state, cameraFor(state));
    drawHUD(ctx, state);
  }

  requestAnimationFrame(frame);
  return { state, screen: 'play' };
}

// Boot when loaded as the page's module.
const canvas = document.getElementById('game');
if (canvas) {
  const params = new URLSearchParams(window.location.search);
  const seed = params.get('seed') ? parseInt(params.get('seed'), 10) : 7;
  startGame(canvas, seed);
}
