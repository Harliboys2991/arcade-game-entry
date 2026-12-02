// The game loop and its states: title → play → pause → game over.
// One frame: read input, step the world at a fixed timestep, paint.
// The loop also owns the best score (localStorage) and the shot
// staging hook that screenshots use (see shots.js).
import { CONFIG } from './config.js';
import { makeRandom } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const seed = seedParam === null ? null : Number(seedParam) || 1;
const random = makeRandom(seed);
const input = createInput(canvas);
const audio = createAudio();
const { world, reset, update } = createWorld(random);
const renderer = createRenderer(canvas);

let mode = 'title';
let best = 0;
try { best = Number(localStorage.getItem('neon-reef-best') || 0) || 0; } catch { best = 0; }

function saveBest() {
  if (world.score > best) {
    best = world.score;
    try { localStorage.setItem('neon-reef-best', String(best)); } catch { /* private mode */ }
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  audio.unlock();
  audio.start();
  reset();
  mode = 'play';
  announce(`Wave 1. Score 0, 3 lives. Collect pearls, dodge urchins.`);
}

function endGame() {
  saveBest();
  audio.gameOver();
  mode = 'over';
  announce(`Game over. Final score ${world.score}, wave ${world.wave}.`);
}

function stepEvents(events) {
  for (const e of events) {
    if (e === 'collect') audio.collect(world.combo);
    else if (e === 'golden') audio.golden();
    else if (e === 'hit') audio.hit();
    else if (e === 'shatter') audio.shatter();
    else if (e === 'dash') audio.dash();
    else if (e === 'waveclear') audio.waveClear();
    else if (e === 'over') endGame();
  }
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  if (input.consumeMute()) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }

  if (mode === 'title') {
    if (input.consumeConfirm()) startGame();
    renderer.draw(world, 'title', best, now / 1000);
    return;
  }
  if (mode === 'over') {
    if (input.consumeConfirm()) startGame();
    renderer.draw(world, 'over', best, now / 1000);
    return;
  }
  if (mode === 'pause') {
    if (input.consumePause()) mode = 'play';
    renderer.draw(world, 'pause', best, now / 1000);
    return;
  }

  // mode === 'play'
  if (input.consumePause()) {
    mode = 'pause';
    renderer.draw(world, 'pause', best, now / 1000);
    return;
  }
  const wantDash = input.consumeDash();
  const axis = input.axis();
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    acc -= STEP;
    guard += 1;
    const events = update(STEP, axis, wantDash && guard === 1);
    stepEvents(events);
    if (mode !== 'play') break;
  }
  renderer.draw(world, 'play', best, now / 1000);
}

// Deterministic screenshot staging (?shot=...&seed=...): the shot
// module drives the world to a fixed, photogenic state, then the
// normal loop takes over for the paint.
const staged = stageShot(params, world, update, reset);
if (staged) {
  mode = staged.mode;
  if (staged.mode === 'over') saveBest();
  if (staged.mode === 'play' || staged.mode === 'over') {
    // Keep the staged frame frozen for the screenshot: no live input.
    window.__shotReady = true;
    renderer.draw(world, staged.mode, staged.best ?? best, staged.time);
  } else {
    window.__shotReady = true;
    renderer.draw(world, staged.mode, staged.best ?? best, staged.time);
  }
} else {
  requestAnimationFrame(frame);
}

// Expose a tiny handle for the playtest probe (not part of the game).
window.__neonReef = {
  get mode() { return mode; },
  get score() { return world.score; },
  get lives() { return world.lives; },
  get wave() { return world.wave; },
  start: startGame,
};
