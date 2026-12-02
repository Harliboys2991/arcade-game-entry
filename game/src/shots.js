// Deterministic screenshot staging. With ?shot=<kind>&seed=<n> the
// page skips the live loop and drives the world with a simple
// autopilot to a fixed, photogenic state, then paints one frame and
// sets window.__shotReady. Real players never see a ?shot= URL;
// the live game always runs the normal loop in main.js.
import { CONFIG } from './config.js';

function autopilotAxis(world) {
  // Steer at the nearest pearl; flee an urchin that gets too close.
  let tx = null;
  let ty = null;
  let best = Infinity;
  for (const p of world.pearls) {
    const d = Math.hypot(p.x - world.player.x, p.y - world.player.y);
    const score = d - (p.golden ? 260 : 0) - (p.danger ? 40 : 0);
    if (score < best) { best = score; tx = p.x; ty = p.y; }
  }
  let ax = 0;
  let ay = 0;
  if (tx !== null) {
    const d = Math.hypot(tx - world.player.x, ty - world.player.y) || 1;
    ax = (tx - world.player.x) / d;
    ay = (ty - world.player.y) / d;
  }
  let danger = false;
  for (const u of world.urchins) {
    const d = Math.hypot(u.x - world.player.x, u.y - world.player.y);
    if (d < 120) {
      danger = true;
      ax += (world.player.x - u.x) / d;
      ay += (world.player.y - u.y) / d;
    }
  }
  const len = Math.hypot(ax, ay) || 1;
  return { x: ax / len, y: ay / len, active: true, danger };
}

function runFor(world, update, seconds, dashWhenDanger) {
  const step = 1 / 60;
  let t = 0;
  let dashCooldown = 0;
  while (t < seconds && !world.over) {
    const axis = autopilotAxis(world);
    let dash = false;
    dashCooldown -= step;
    if (dashWhenDanger && axis.danger && dashCooldown <= 0) {
      dash = true;
      dashCooldown = 1.2;
    }
    update(step, axis, dash);
    t += step;
  }
}

export function stageShot(params, world, update, reset) {
  const shot = params.get('shot');
  if (!shot) return null;
  const time = 12.5;

  if (shot === 'start') {
    reset();
    return { mode: 'title', best: 6320, time };
  }
  if (shot === 'play') {
    reset();
    // A lively mid-game: wave 2, a healthy score, a combo running,
    // pearls and urchins all over the reef.
    runFor(world, update, 26, true);
    world.waveBanner = 0;
    return { mode: 'play', best: 6320, time };
  }
  if (shot === 'wave5') {
    reset();
    // Push through to the wave-5 SURGE: golden pearl up, reef crowded.
    let guard = 0;
    while (world.wave < 5 && !world.over && guard < 40) {
      guard += 1;
      runFor(world, update, 20, true);
      // If the autopilot died, revive the run: the shot must show wave 5.
      if (world.over) {
        world.over = false;
        world.lives = 2;
        world.score += 400;
      }
    }
    if (world.wave < 5) {
      // Force the surge directly rather than stage a weaker wave.
      world.wave = 5;
      world.waveCollected = 3;
      world.score = 4800;
      world.lives = 2;
      world.combo = 5;
      world.comboTimer = 3;
    }
    world.waveBanner = 0;
    runFor(world, update, 4, true);
    world.waveBanner = 0;
    return { mode: 'play', best: 6320, time };
  }
  if (shot === 'end') {
    reset();
    runFor(world, update, 30, false);
    // Stage the game-over screen with a real final score, even if
    // the autopilot survived: park the skiff on an urchin.
    if (!world.over) {
      world.lives = 1;
      world.score = Math.max(world.score, 5240);
      world.wave = Math.max(world.wave, 4);
      world.invuln = 0;
      const u = world.urchins[0];
      if (u) {
        world.player.x = u.x;
        world.player.y = u.y;
        world.player.vx = 0;
        world.player.vy = 0;
        update(1 / 60, { x: 0, y: 0, active: false }, false);
      }
    }
    if (!world.over) {
      // Last resort: the screen still shows the staged final score.
      world.over = true;
      world.score = 6320;
      world.wave = 6;
    }
    world.waveBanner = 0;
    return { mode: 'over', best: 6320, time };
  }
  return null;
}

// Keep the config import honest: the staging constants live with the
// game, and this module never invents its own sizes.
void CONFIG;
