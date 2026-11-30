// Emberfall Isle — tiny WebAudio synth. No audio assets, no network.
let ctx = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur, type, vol, slideTo) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.15, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

export function playSound(name) {
  try {
    if (name === 'chop') blip(180, 0.08, 'square', 0.12, 90);
    else if (name === 'pickup') blip(660, 0.1, 'sine', 0.14, 990);
    else if (name === 'craft') { blip(440, 0.09, 'triangle', 0.14); setTimeout(() => blip(660, 0.12, 'triangle', 0.14), 90); }
    else if (name === 'growl') blip(90, 0.5, 'sawtooth', 0.1, 55);
    else if (name === 'eat') blip(520, 0.07, 'sine', 0.12, 700);
    else if (name === 'hurt') blip(220, 0.2, 'sawtooth', 0.16, 110);
  } catch {
    // Sound is garnish; a blocked AudioContext must never break the game.
  }
}
